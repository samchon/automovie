import assert from "node:assert/strict";
import { nclose, throwsError } from "@automovie/config";
import type { IAutoMovieSoftAnchor, IAutoMovieSoftBodyDomain, IAutoMovieValidation, IAutoMovieWearableSoftFrame } from "@automovie/interface";
import { describe, test } from "vitest";
import { hasViolation } from "../internal/test/archetypes/hasViolation";
import { test12ValuesClose } from "../internal/test/engine/test12ValuesClose";
import { wearableSoftBodyTestActorFrame as actorFrame } from "../internal/test/engine/wearableSoftBodyTestActorFrame";
import { wearableSoftBodyTestAdmission } from "../internal/test/engine/wearableSoftBodyTestAdmission";
import { wearableSoftBodyTestBone as bone } from "../internal/test/engine/wearableSoftBodyTestBone";
import { wearableSoftBodyTestBoundaries } from "../internal/test/engine/wearableSoftBodyTestBoundaries";
import { wearableSoftBodyTestDomain as domain } from "../internal/test/engine/wearableSoftBodyTestDomain";
import { AutoMovieEngineSoftBody } from "./AutoMovieEngineSoftBody";

/**
 * Observe only successful admission; this does not synthesize missing capsule
 * geometry.
 */
function clean(validation: IAutoMovieValidation): boolean {
  return validation.success === true;
}

describe("AutoMovieEngineSoftBody wearable boundaries", (): void => {
  /**
   * Moving attachments and shared capsules follow one fixed-step pose snapshot.
   *
   * Scenarios:
   *
   * 1. A bone-bound anchor follows its bone to x = 1, the free particle leaves the
   *    torso capsule at its radius with one contact, the budget counts one anchor
   *    and one capsule per step over four boundary records, and a repeat run is
   *    identical.
   * 2. Full structural stiffness moves the free particle toward the moved anchor and
   *    its x coordinate matches the full-projection expectation.
   * 3. A static curtain keeps its exact rest state.
   * 4. Validation refuses a bound anchor that also states a position, a blank
   *    capsule actor, a zero radius and coincident capsule ends, and leaves an
   *    unresolved moving capsule clean.
   * 5. Budget overflow, a missing actor, a non-unit rotation, a static seek of a
   *    moving domain, and boundary records missing an anchor or a capsule
   *    refuse.
   * 6. A node-bound anchor adds its offset, a capsule-only domain budgets one
   *    record, a named state starts at step 0, and a distant capsule leaves the
   *    rest untouched.
   * 7. Wearable admission refuses fractional steps, missing frames, a domain with no
   *    moving boundary, a misnumbered frame, missing or repeated nodes, actors
   *    and bones, non-finite coordinates, and invalid subject bounds.
   * 8. The boundary solver refuses missing, misnumbered, invalid, static, repeated,
   *    non-finite, blank, foreign and zero-radius records.
   * 9. A particle coincident with a point, horizontal or diagonal capsule returns
   *    finite positions.
   *
   * @evidence contracts/development/testing.md#behavioral-verification Calls actual domain admission, wearable boundary resolution and static/moving solvers, observing anchor/capsule geometry, structural projection, exact replay/rest records, budget counts and the original refusals; directly invokes extracted original Scenarios 7, 8 and 9 in order.
   * @evidence contracts/development/testing.md#independent-expectations Literal bone/node targets, .25 capsule radius and two-step boundary counts determine expectations; the .5 rest link from moved anchor(1,1) independently implies free x=1-1/sqrt(5). Existing tolerances stay unchanged and formerly exact numeric/JSON records use the existing shape-preserving zero-tolerance comparator.
   * @evidence contracts/development/common.md#meaningful-documentation Bone- and node-bound anchors, capsules, stiffness and a static twin exercise placement. Malformed bindings, missing frames, budgets and degenerate contacts exercise distinct refusal and finite fallback cases.
   */
  test("Moving attachments and shared capsules follow one fixed-step pose snapshot", (): void => {
    const simulate = AutoMovieEngineSoftBody.prepareSimulateAutoMovieWearableSoftBody(
      {
        domain: domain(),
        subjectIndex: 0,
        maxSubjects: 1,
      },
    );
    const moment = { step: 1, frames: [actorFrame(0, 0), actorFrame(1, 1)] };
    const solved = simulate(moment);
    const again = simulate(moment);
    assert.ok(test12ValuesClose(
        {
          anchorX: solved.state.positions[0],
          capsuleDistance: nclose(Math.abs(solved.state.positions[5]!), 0.25),
          contacts: solved.state.contacts,
          budget: solved.budget,
          deterministic: test12ValuesClose(solved.state, again.state),
        },
        {
          anchorX: 1,
          capsuleDistance: true,
          contacts: 1,
          budget: {
            subjectIndex: 0,
            maxSubjects: 1,
            anchorsPerStep: 1,
            capsulesPerStep: 1,
            bonesPerStep: 0,
            boundaryRecords: 4,
          },
          deterministic: true,
        },
      ), "wearable cloth follows its current bone, leaves the current capsule, and reports cost");

    const coupledDomain: IAutoMovieSoftBodyDomain = {
      ...domain(),
      solver: {
        ...domain().solver,
        stiffness: { structural: 1, shear: 0, bend: 0 },
      },
      colliders: [],
    };
    const coupled = AutoMovieEngineSoftBody.prepareSimulateAutoMovieWearableSoftBody({
      domain: coupledDomain,
      subjectIndex: 0,
      maxSubjects: 1,
    })({
      step: 1,
      frames: [actorFrame(0, 0), actorFrame(1, 1)],
    });
    assert.ok(test12ValuesClose(
        {
          anchorX: coupled.state.positions[0],
          freeParticleMoved: coupled.state.positions[3]! > 0.5,
          // Full projection of the 0.5 m rest link from the anchor at (1, 1).
          freeParticleX: nclose(
            coupled.state.positions[3]!,
            1 - 1 / Math.sqrt(5),
          ),
        },
        { anchorX: 1, freeParticleMoved: true, freeParticleX: true },
      ), "nonzero structural stiffness transfers a moving anchor to the free particle");

    const staticDomain: IAutoMovieSoftBodyDomain = {
      ...domain(),
      id: "curtain",
      anchors: [{ id: "rail", particle: 0, position: { x: 0, y: 1, z: 0 } }],
      colliders: [],
    };
    assert.ok(test12ValuesClose(
        AutoMovieEngineSoftBody.prepareSimulateSoftBody(staticDomain)(1).positions,
        staticDomain.rest,
      ), "the legacy static path retains its exact rest state");

    const invalidAnchor: IAutoMovieSoftBodyDomain = {
      ...domain(),
      anchors: domain().anchors.map(
        (anchor: IAutoMovieSoftAnchor): IAutoMovieSoftAnchor => ({
          ...anchor,
          position: { x: 0, y: 1, z: 0 },
        }),
      ),
    };
    const invalidCapsule: IAutoMovieSoftBodyDomain = {
      ...domain(),
      colliders: [
        {
          kind: "body-capsule",
          id: "bad",
          actor: "",
          capsule: { from: "hips", to: "head", radius: 0 },
        },
      ],
    };
    const embeddedMovingCapsule: ReturnType<
      typeof AutoMovieEngineSoftBody.validateSoftBodyDomain
    > = AutoMovieEngineSoftBody.validateSoftBodyDomain({ domain: domain() });
    assert.deepEqual({
        anchorPosition: hasViolation(
          AutoMovieEngineSoftBody.validateSoftBodyDomain({
            domain: invalidAnchor,
          }),
          "type",
          "anchors[0].position",
        ),
        radius: hasViolation(
          AutoMovieEngineSoftBody.validateSoftBodyDomain({
            domain: invalidCapsule,
          }),
          "range",
          "colliders[0].capsule.radius",
        ),
        distinctEndpoints: hasViolation(
          AutoMovieEngineSoftBody.validateSoftBodyDomain({
            domain: {
              ...invalidCapsule,
              colliders: [
                {
                  kind: "body-capsule",
                  id: "same-endpoint",
                  actor: "soloist",
                  capsule: { from: "hips", to: "hips", radius: 0.25 },
                },
              ],
            },
          }),
          "range",
          "colliders[0].capsule.to",
        ),
        unresolvedDoesNotEmbed: clean(embeddedMovingCapsule),
      }, {
        anchorPosition: true,
        radius: true,
        distinctEndpoints: true,
        unresolvedDoesNotEmbed: true,
      }, "validation refuses contradictory bindings but never invents an origin capsule");

    assert.deepEqual({
        budget: throwsError(
          () =>
            AutoMovieEngineSoftBody.prepareSimulateAutoMovieWearableSoftBody({
              domain: domain(),
              subjectIndex: 1,
              maxSubjects: 1,
            })({
              step: 1,
              frames: [actorFrame(0, 0), actorFrame(1, 1)],
            }),
          "budget",
        ),
        actor: throwsError(
          () =>
            AutoMovieEngineSoftBody.prepareSimulateAutoMovieWearableSoftBody({
              domain: domain(),
              subjectIndex: 0,
              maxSubjects: 1,
            })({
              step: 0,
              frames: [{ step: 0, nodes: [], actors: [] }],
            }),
          'missing actor "actor"',
        ),
        rotation: throwsError(
          () =>
            AutoMovieEngineSoftBody.prepareSimulateAutoMovieWearableSoftBody({
              domain: domain(),
              subjectIndex: 0,
              maxSubjects: 1,
            })({
              step: 0,
              frames: [
                {
                  ...actorFrame(0, 0),
                  actors: [
                    {
                      actor: "actor",
                      bones: [
                        {
                          ...bone("leftShoulder", 0, 1),
                          worldRotation: { x: 0, y: 0, z: 0, w: 2 },
                        },
                        bone("hips", 0, 0),
                        bone("head", 0, 1),
                      ],
                    },
                  ],
                },
              ],
            }),
          "unit length",
        ),
        unresolvedStatic: throwsError(
          () =>
            AutoMovieEngineSoftBody.prepareSimulateSoftBody(domain())(1),
          "resolved moving boundaries",
        ),
        missingAnchorBoundary: throwsError(
          () =>
            AutoMovieEngineSoftBody.prepareSimulateSoftBodyWithBoundaries(domain())(0, [
              {
                step: 0,
                anchors: [],
                capsules: [
                  {
                    id: "torso",
                    from: { x: 0, y: 0, z: 0 },
                    to: { x: 0, y: 1, z: 0 },
                    radius: 0.25,
                  },
                ],
              },
            ]),
          "missing authored moving anchor",
        ),
        missingCapsuleBoundary: throwsError(
          () =>
            AutoMovieEngineSoftBody.prepareSimulateSoftBodyWithBoundaries(domain())(0, [
              {
                step: 0,
                anchors: [{ particle: 0, position: { x: 0, y: 1, z: 0 } }],
                capsules: [],
              },
            ]),
          "missing authored body capsule",
        ),
      }, {
        budget: true,
        actor: true,
        rotation: true,
        unresolvedStatic: true,
        missingAnchorBoundary: true,
        missingCapsuleBoundary: true,
      }, "missing moving facts and admission overflow are explicit failures");

    const nodeDomain: IAutoMovieSoftBodyDomain = {
      ...domain(),
      id: "flag",
      anchors: [
        {
          id: "pole",
          particle: 0,
          position: null,
          binding: {
            kind: "node",
            node: "pole",
            offset: { x: 0.25, y: 0, z: 0 },
          },
        },
      ],
      colliders: [],
    };
    const nodeFrame: IAutoMovieWearableSoftFrame = {
      step: 0,
      nodes: [
        {
          node: "pole",
          worldPosition: { x: 1, y: 1, z: 0 },
          worldRotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      ],
      actors: [],
    };
    const capsuleOnly: IAutoMovieSoftBodyDomain = {
      ...domain(),
      anchors: [],
    };
    const farCapsuleFrame: ReturnType<typeof actorFrame> = actorFrame(0, 0);
    farCapsuleFrame.actors[0]!.bones = [
      bone("leftShoulder", 0, 1),
      bone("hips", 10, 0),
      bone("head", 10, 1),
    ];
    const farCapsule = AutoMovieEngineSoftBody.prepareSimulateAutoMovieWearableSoftBody({
      domain: capsuleOnly,
      subjectIndex: 0,
      maxSubjects: 1,
    })({
      step: 0,
      frames: [farCapsuleFrame],
    });
    assert.ok(test12ValuesClose(
        {
          nodeAnchor: AutoMovieEngineSoftBody.prepareSimulateAutoMovieWearableSoftBody({
            domain: nodeDomain,
            subjectIndex: 0,
            maxSubjects: 1,
          })({
            step: 0,
            frames: [nodeFrame],
          }).state.positions[0],
          capsuleOnly: AutoMovieEngineSoftBody.prepareSimulateAutoMovieWearableSoftBody({
            domain: capsuleOnly,
            subjectIndex: 0,
            maxSubjects: 1,
          })({
            step: 0,
            frames: [actorFrame(0, 0)],
          }).budget,
          namedState: AutoMovieEngineSoftBody.prepareSimulateAutoMovieWearableSoftBody({
            domain: {
              ...domain(),
              states: [{ id: "draped", anchors: [] }],
            },
            subjectIndex: 0,
            maxSubjects: 1,
            state: "draped",
          })({
            step: 0,
            frames: [actorFrame(0, 0)],
          }).state.step,
          farCapsuleContacts: farCapsule.state.contacts,
          farCapsulePositionsUnchanged: test12ValuesClose(
            farCapsule.state.positions,
            capsuleOnly.rest,
          ),
        },
        {
          nodeAnchor: 1.25,
          capsuleOnly: {
            subjectIndex: 0,
            maxSubjects: 1,
            anchorsPerStep: 0,
            capsulesPerStep: 1,
            bonesPerStep: 0,
            boundaryRecords: 1,
          },
          namedState: 0,
          farCapsuleContacts: 0,
          farCapsulePositionsUnchanged: true,
        },
      ), "node anchors, capsule-only boundaries, and named state inputs remain explicit");

    wearableSoftBodyTestAdmission(staticDomain, nodeDomain, capsuleOnly);
    wearableSoftBodyTestBoundaries(staticDomain);
  });
});
