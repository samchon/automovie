import { nclose, throwsError, vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import {
  type AutoMovieHumanoidBone,
  type IAutoMovieActionTarget,
  type IAutoMovieBone,
  type IAutoMovieClip,
  IAutoMovieCompiledFormation,
  IAutoMovieFormationMotion,
  type IAutoMovieFramedSubject,
  type IAutoMovieGeometry,
  type IAutoMovieModel,
  type IAutoMovieModelPart,
  type IAutoMovieQuaternion,
  type IAutoMovieResolvedCamera,
  type IAutoMovieSceneNode,
  type IAutoMovieSkeleton,
  type IAutoMovieSubjectBox,
  type IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieEngineDefaultSubjectHeight,
  AutoMovieEngineFraming,
  AutoMovieEngineFramingAimFraction,
  AutoMovieEngineFramingHeightFraction,
  AutoMovieEngineProjection,
} from "../index";
import { createSkeleton } from "../internal/test/archetypes/createSkeleton";
import { namedFacts } from "../internal/test/archetypes/namedFacts";
import {
  cameraSubjectExtentFixture,
} from "../internal/test/engine/cameraSubjectExtentFixture";
import {
  createFilmCameraWidthFixture,
} from "../internal/test/engine/createFilmCameraWidthFixture";
import {
  createFilmFacadeTransform as transform,
} from "../internal/test/engine/createFilmFacadeTransform";
import {
  createFilmFacadeYaw as yaw,
} from "../internal/test/engine/createFilmFacadeYaw";
import { IDENTITY_TRANSFORM } from "../internal/test/engine/IDENTITY_TRANSFORM";
import type {
  IFilmCameraClearanceBox,
} from "../internal/test/engine/IFilmCameraClearanceBox";
import type {
  IFilmFacadeGrade,
} from "../internal/test/engine/IFilmFacadeGrade";

describe("AutoMovieEngineFraming", (): void => {
  test("nodeSubjectBox places a node's rest extent in the world", (): void => {
    function place(
      x: number,
      y: number,
      z: number,
      turned: boolean,
    ): IAutoMovieTransform {
      return {
        translation: { x, y, z },
        rotation: turned
          ? { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 }
          : { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      };
    }
    function close(
      actual: IAutoMovieSubjectBox,
      expected: IAutoMovieSubjectBox,
    ): boolean {
      return (
        vclose(actual.min, expected.min, 1e-12) &&
        vclose(actual.max, expected.max, 1e-12)
      );
    }
    assert.equal(
      close(
        AutoMovieEngineFraming.nodeSubjectBox(place(2, 0.5, -3, false), {
          min: { x: 0, y: 0, z: 0 },
          max: { x: 0, y: 1.8, z: 0 },
        }),
        { min: { x: 2, y: 0.5, z: -3 }, max: { x: 2, y: 2.3, z: -3 } },
      ),
      true,
      "a heights-only extent is a segment at the node",
    );
    assert.equal(
      close(
        AutoMovieEngineFraming.nodeSubjectBox(place(10, 0, 0, true), {
          min: { x: 0, y: 0, z: -1 },
          max: { x: 2, y: 1, z: 1 },
        }),
        { min: { x: 9, y: 0, z: -2 }, max: { x: 11, y: 1, z: 0 } },
      ),
      true,
      "a turned box is bounded by its placed corners",
    );
  });

  test("unionSubjectBoxes is the per-axis extreme of the corners of a list of boxes", (): void => {
    assert.deepEqual(AutoMovieEngineFraming.unionSubjectBoxes([]), null, "empty");
    const only: IAutoMovieSubjectBox = {
      min: { x: -1, y: 0, z: 2 },
      max: { x: 1, y: 3, z: 4 },
    };
    const single: IAutoMovieSubjectBox | null = AutoMovieEngineFraming.unionSubjectBoxes(
      [only],
    );
    assert.deepEqual(single, only, "single corners");
    assert.equal(single !== only, true, "single is new");
    const mixed: IAutoMovieSubjectBox | null = AutoMovieEngineFraming.unionSubjectBoxes(
      [
        only,
        { min: { x: -5, y: 1, z: 3 }, max: { x: 0, y: 2, z: 3 } },
        { min: { x: 0, y: -2, z: 2 }, max: { x: 0, y: 9, z: 7 } },
      ],
    );
    assert.deepEqual(
      mixed,
      {
      min: { x: -5, y: -2, z: 2 },
      max: { x: 1, y: 9, z: 7 },
    },
      "mixed",
    );
    assert.deepEqual(only.min, { x: -1, y: 0, z: 2 }, "first unchanged");
    const many: IAutoMovieSubjectBox[] = Array.from(
      { length: 300_000 },
      (_: unknown, index: number): IAutoMovieSubjectBox => ({
        min: { x: index, y: 0, z: 0 },
        max: { x: index + 1, y: 1, z: 1 },
      }),
    );
    assert.deepEqual(
      AutoMovieEngineFraming.unionSubjectBoxes(many),
      {
      min: { x: 0, y: 0, z: 0 },
      max: { x: 300_000, y: 1, z: 1 },
    },
      "many",
    );
  });
});

describe("AutoMovieEngineFraming.computeRestHeight", (): void => {
  /**
   * `computeRestHeight` is the rig's joint span. The fixture skeleton, with
   * identity rest rotations so world y is a running sum, has the head at y = 1 +
   * 0.2 + 0.2 + 0.2 + 0.1 = 1.7 and the left lower leg at y = 1 - 0.1 - 0.4 =
   * 0.5: a span of 1.2.
   *
   * Scenarios:
   *
   * 1. The fixture skeleton measures 1.2.
   * 2. A skeleton with no bones measures 0.
   * 3. Two hips bones are refused naming bones[1].bone and the first at
   *    bones[0].bone.
   * 4. A spine whose parent hips is absent is refused naming the missing bone.
   * 5. A hips and spine parent cycle is refused instead of recursing.
   *
   * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the independent 1.2-metre joint span, empty skeleton and missing, duplicate or cyclic bone identities.
   * @evidence contracts/development/testing.md#behavioral-verification The test calls computeRestHeight for both valid fixtures and each malformed hierarchy, then checks the span and refusal addresses.
   * @evidence contracts/development/testing.md#independent-expectations Identity rest rotations make world height the sum of local Y offsets. The authored highest joint is at 1.7 and the lowest at 0.5, giving 1.2 metres. An empty skeleton has no span and invalid identity graphs cannot be traversed.
   */
  test("`computeRestHeight` is the rig's joint span", (): void => {
    function bone(
      name: AutoMovieHumanoidBone,
      parent: AutoMovieHumanoidBone | null,
    ): IAutoMovieBone {
      return {
        bone: name,
        parent,
        rest: IDENTITY_TRANSFORM,
        constraint: null,
      };
    }
    function rig(bones: IAutoMovieBone[]): IAutoMovieSkeleton {
      return {
        id: "bad-skeleton",
        bones,
      };
    }
    assert.ok(nclose(
        AutoMovieEngineFraming.computeRestHeight(createSkeleton()),
        1.2,
        1e-12,
      ), "fixture");
    assert.equal(AutoMovieEngineFraming.computeRestHeight({ id: "empty", bones: [] }), 0, "boneless");
    assert.ok(throwsError(
        () =>
          AutoMovieEngineFraming.computeRestHeight(
            rig([bone("hips", null), bone("hips", null)]),
          ),
        [
          'skeleton "bad-skeleton" bone "hips" is duplicated at bones[1].bone; first declared at bones[0].bone',
        ],
      ), "duplicate");
    assert.ok(throwsError(
        () =>
          AutoMovieEngineFraming.computeRestHeight(rig([bone("spine", "hips")])),
        ['skeleton "bad-skeleton" bone "hips" was not provided'],
      ), "missing parent");
    assert.ok(throwsError(
        () =>
          AutoMovieEngineFraming.computeRestHeight(
            rig([bone("hips", "spine"), bone("spine", "hips")]),
          ),
        ['skeleton "bad-skeleton" bone parent cycle includes "hips"'],
      ), "cycle");
  });
});

describe("AutoMovieEngineFraming.createPerformShotSubjectFramer", (): void => {
  /**
   * Group framing keeps the opening fit and reads the current union's center.
   *
   * Scenarios:
   *
   * 1. Two unmeasured subjects open six metres apart. The opening box is 1.7 metres
   *    tall and has radius three.
   * 2. Translation starts before rotation has authority, so the baked frame starts
   *    only when both channels have begun. Its moving union changes base on
   *    forward and reverse seeks, keeping the opening height and radius.
   * 3. The framer reads the unmeasured subjects' fallback rigs during opening fit
   *    and never requests either rig from its changing-time function.
   * 4. Two instances of a shared box use one geometry realization per group and
   *    keep their own placements. A later group sees the borrowed model's new
   *    width, while the first group still follows with its prepared width.
   *
   * @evidence contracts/development/common.md#meaningful-documentation The scenarios identify the opening fit, later center sampling, paired transform authority and read counts for fallback rigs and shared geometry.
   * @evidence contracts/development/testing.md#behavioral-verification The test calls the group framer on prepared subjects and samples its opening and live positions in both orders. Counted inputs observe fallback rig requests and native geometry reads for shared instances, including a later request after the model changes.
   * @evidence contracts/development/testing.md#independent-expectations Two subjects six metres apart have half-span three and stand-in height 1.7. Translation alone cannot supply the baked frame before rotation starts. The shared boxes initially span nine metres across one metre of depth, with one instance scaled to twice its width. After the source width doubles the next group spans twelve metres.
   */
  test("group framing keeps the opening fit and reads the current union's center", (): void => {
    const moving: IAutoMovieClip = {
      id: "cross",
      name: null,
      duration: 1,
      loop: "none",
      tracks: [
        {
          channel: { kind: "node", node: "mover", path: "translation" },
          times: [0.25, 1],
          values: [2, 0, 0, 8, 0, 0],
          interpolation: "linear",
        },
        {
          channel: { kind: "node", node: "mover", path: "rotation" },
          times: [0.5, 1],
          values: [0, 0, 0, 1, 0, 0, 0, 1],
          interpolation: "linear",
        },
      ],
    };
    const queried: string[] = [];
    const context: Parameters<typeof AutoMovieEngineFraming.createPerformShotSubjectFramer>[0] = {
      staged: { scene: { nodes: [] } },
      nodePositions: new Map<string, IAutoMovieVector3>([
        ["mover", { x: 0, y: 0, z: 0 }],
        ["still", { x: 6, y: 0, z: 0 }],
      ]),
      formationById: new Map<string, IAutoMovieCompiledFormation>(),
      formationPoints: new Map<string, IAutoMovieVector3>(),
      targetAt: undefined,
      skeleton: (node: string): null => {
        queried.push(node);
        return null;
      },
    };
    const framer: ReturnType<typeof AutoMovieEngineFraming.createPerformShotSubjectFramer> =
      AutoMovieEngineFraming.createPerformShotSubjectFramer(context, {
        models: undefined,
        formationMotions: [],
        motions: {},
        objectMotions: [moving],
        rotations: new Map<string, IAutoMovieQuaternion>(),
      });
    const subject: IAutoMovieFramedSubject = framer({
      kind: "group",
      nodes: ["mover", "still"],
    });
    assert.ok(subject.base.x === 3 &&
        subject.base.y === 0 &&
        subject.base.z === 0 &&
        subject.height === 1.7 &&
        subject.radius === 3, "opening group fit is the six-metre union");
    if (subject.at === null)
      throw new Error("the driven group lost its time reader");
    const at: NonNullable<IAutoMovieFramedSubject["at"]> = subject.at;
    const beforeRotation: IAutoMovieVector3 = at(0.375);
    const close: IAutoMovieVector3 = at(1);
    const reverse: IAutoMovieVector3 = at(0.625);
    assert.ok(beforeRotation.x === 3 &&
        close.x === 7 &&
        reverse.x === 5.5 &&
        at(0).x === 3, "two started channels govern the group center at each seek");
    assert.deepEqual(queried, ["mover", "still"], "fallback geometry is read before sampling time");

    let width: number = 2;
    let geometryReads: number = 0;
    const model: IAutoMovieModel = {
      id: "shared-box",
      name: null,
      origin: "generated",
      parts: [
        {
          id: "box",
          name: null,
          get geometry(): IAutoMovieGeometry {
            geometryReads++;
            return {
              type: "primitive",
              shape: { type: "box", width, height: 2, depth: 1 },
            };
          },
          material: null,
          attachedBone: null,
          transform: transform(0, 1, 0),
        },
      ],
      skeleton: null,
      body: null,
      materials: [],
      asset: null,
    };
    const mover: IAutoMovieSceneNode = {
      id: "mover",
      model: model.id,
      transform: transform(0, 0, 0),
      motion: null,
      pose: null,
    };
    const still: IAutoMovieSceneNode = {
      ...mover,
      id: "still",
      transform: { ...transform(6, 0, 0), scale: { x: 2, y: 1, z: 1 } },
    };
    const measured: typeof framer =
      AutoMovieEngineFraming.createPerformShotSubjectFramer(
        { ...context, staged: { scene: { nodes: [mover, still] } } },
        {
          models: [model],
          formationMotions: [],
          motions: {},
          objectMotions: [moving],
          rotations: new Map<string, IAutoMovieQuaternion>(),
        },
      );
    assert.equal(geometryReads, 0, "framer creation does not realize geometry");
    const target: IAutoMovieActionTarget = {
      kind: "group",
      nodes: ["mover", "still"],
    };
    const first: IAutoMovieFramedSubject = measured(target);
    assert.ok(nclose(first.base.x, 3.5) &&
        nclose(first.height, 2) &&
        first.radius !== undefined &&
        nclose(first.radius, Math.hypot(9, 1) / 2), "the group box includes each occurrence at its own transform");
    if (first.at === null)
      throw new Error("the measured group lost its time reader");
    assert.ok(nclose(first.at(1).x, 6.5) && nclose(first.at(0).x, 3.5), "live sampling moves the prepared box through forward and reverse seeks");
    assert.equal(geometryReads, 1, "two instances realize their model once");

    width = 4;
    const next: IAutoMovieFramedSubject = measured(target);
    assert.ok(nclose(next.base.x, 4) &&
        next.radius !== undefined &&
        nclose(next.radius, Math.hypot(12, 1) / 2) &&
        nclose(first.at(1).x, 6.5), "another group measures the current model and leaves the prepared group intact");
    assert.equal(geometryReads, 2, "another group realizes the model once more");
  });
});

describe("AutoMovieEngineFraming.formationSubjectBox", (): void => {
  /** A line 100 m across and 20 m deep, with a half-metre member radius. */
  const UNIT: IAutoMovieCompiledFormation = {
    version: 1,
    id: "line",
    count: 2_000,
    anonymousCount: 2_000,
    model: "member",
    layout: {
      kind: "line",
      ranks: 20,
      files: 100,
      spacing: { lateral: 1, depth: 1 },
    },
    anchor: { x: 0, y: 0, z: 0 },
    ground: [],
    facingDeg: 0,
    seed: 1,
    bounds: { min: { x: -50, y: 0, z: 0 }, max: { x: 50, y: 0, z: 20 } },
    centroid: { x: 0, y: 0, z: 10 },
    projectionRadius: 0.5,
    chunks: [],
    heroes: [],
    lod: [],
    phase: { seed: 1 },
    digest: "sha256:line",
  };

  /**
   * One member, measured rather than assumed.
   *
   * Deliberately unlike the stand-in {@link formationMemberExtent} falls back to
   * and unlike the flat `y` of the unit's own bounds, so the box below can only
   * carry these two numbers by having read THIS member: a solve that ignored the
   * supplied extent would raise the box to 1.7 or leave it flat, and either shows
   * up as a different number rather than as the same one.
   */
  const MEMBER: { min: number; max: number } = { min: 0.2, max: 2.4 };

  /** The unit marches 500 m to its right over the first second. */
  const MARCH: IAutoMovieFormationMotion[] = [
    {
      id: "march",
      formation: "line",
      action: "advance",
      start: 0,
      end: 1,
      from: {
        translation: { x: 0, y: 0, z: 0 },
        facingOffsetDeg: 0,
        spacingScale: { lateral: 1, depth: 1 },
      },
      to: {
        translation: { x: 500, y: 0, z: 0 },
        facingOffsetDeg: 0,
        spacingScale: { lateral: 1, depth: 1 },
      },
      easing: "linear",
    },
  ];

  function boxAt(
    seconds: number,
    motions: IAutoMovieFormationMotion[] = [],
  ): ReturnType<typeof AutoMovieEngineFraming.formationSubjectBox> {
    return AutoMovieEngineFraming.formationSubjectBox({
      formation: UNIT,
      motions,
      member: MEMBER,
      seconds,
    });
  }

  const HALF_Y: number = Math.tan((40 * Math.PI) / 360);

  const ASPECT: number = 16 / 9;

  /** A camera at `position`, looking down world −Z (glTF identity). */
  function lens(position: IAutoMovieVector3): IAutoMovieResolvedCamera {
    return {
      position,
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    };
  }

  function sees(
    camera: IAutoMovieResolvedCamera,
    box: ReturnType<typeof AutoMovieEngineFraming.formationSubjectBox>,
    far: number = 200,
  ): boolean {
    return AutoMovieEngineProjection.intersectsPerspectiveFrustumBox({
      camera,
      min: box.min,
      max: box.max,
      near: 0.1,
      far,
      halfY: HALF_Y,
      aspect: ASPECT,
    });
  }

  /** The old check: a 1.7 m segment standing at the unit's centroid. */
  function seesCentroid(
    camera: IAutoMovieResolvedCamera,
    far: number = 200,
  ): boolean {
    return AutoMovieEngineProjection.intersectsPerspectiveFrustumSegment({
      camera,
      from: UNIT.centroid,
      to: {
        x: UNIT.centroid.x,
        y: UNIT.centroid.y + AutoMovieEngineDefaultSubjectHeight,
        z: UNIT.centroid.z,
      },
      near: 0.1,
      far,
      halfY: HALF_Y,
      aspect: ASPECT,
    });
  }

  /**
   * A formation is a subject with an extent: the box its members occupy, taken
   * from the unit's own transformed bounds, and judged for readability as that
   * box rather than as a segment at its centroid.
   *
   * A compiled formation stores where its members STAND, so its bounds are a
   * footprint: flat, and one member's body-width narrower than the unit really
   * is. The member's own extent supplies the height and the builder's projection
   * radius the overhang, which is why the box below is `[-50.5, 50.5] × [0.2,
   * 2.4] × [-0.5, 20.5]` for a line designed `[-50, 50] × [0, 20]` whose member
   * occupies `[0.2, 2.4]`.
   *
   * The readability consequence is the reason this matters. A hundred-meter line
   * cannot be inside a frame the way a person is; it reads when the frame holds
   * any part of it. The old segment answered for one point, so it called a unit
   * absent whenever the shot framed a flank, and the fix must find the flank
   * without merely calling everything readable.
   *
   * Scenarios:
   *
   * 1. The box is the transformed bounds, padded by a member's radius and raised by
   *    a member's height; reduced for the solve it gives the unit's bottom
   *    centre, its member height, and half its horizontal diagonal.
   * 2. A member with no supplied model takes the documented stand-in height, so a
   *    unit is never framed as a flat carpet.
   * 3. A camera aimed at the line's right flank reads the unit, while the segment at
   *    its centroid — 45 m off the lens axis — reports it absent. That gap IS the
   *    defect.
   * 4. A camera standing inside the line, seeing nothing but members, reads it too:
   *    the short frustum intersects the box while the centroid segment does not.
   * 5. A camera pointed away from the unit still reads nothing, so widening the test
   *    did not make a formation unconditionally present.
   * 6. A cue moves the box: the unit that marched 500 m to its right is no longer
   *    read by the camera that framed it at rest, because the box is measured
   *    under the cue playing at that instant.
   * 7. A group's box is the union of what its members occupy, so a node standing
   *    behind the line widens the same subject.
   *
   * @evidence contracts/development/common.md#meaningful-documentation The scenarios describe live formation bounds, stand-in height, flank and inside views, a cue-driven move and group union.
   * @evidence contracts/development/testing.md#behavioral-verification The test measures an authored formation and its direct framed box, then checks sampled box, segment and moving-view intersections. Its final group check adds a subject outside the formation.
   * @evidence contracts/development/testing.md#independent-expectations The authored 100-metre footprint gains a 0.5-metre radius on each edge and extends vertically from 0.2 to 2.4 metres. A view at the flank can intersect that box while missing the centered segment. Moving the formation 500 metres shifts its current box out of the same look.
   */
  test("a formation is a subject with an extent", (): void => {
    const rest: ReturnType<typeof AutoMovieEngineFraming.formationSubjectBox> =
      boxAt(0);
    assert.deepEqual(namedFacts([
        // The unit's bounds are level at `y` of 0, so every vertical number below
        // is the member's own extent and nothing else could have supplied it.
        [
          "min",
          (): boolean => vclose(rest.min, { x: -50.5, y: MEMBER.min, z: -0.5 }),
        ],
        [
          "max",
          (): boolean => vclose(rest.max, { x: 50.5, y: MEMBER.max, z: 20.5 }),
        ],
        [
          "base",
          (): boolean =>
            vclose(AutoMovieEngineFraming.framedBoxOf(rest).base, {
              x: 0,
              y: MEMBER.min,
              z: 10,
            }),
        ],
        [
          "height",
          (): boolean =>
            nclose(
              AutoMovieEngineFraming.framedBoxOf(rest).height,
              MEMBER.max - MEMBER.min,
            ),
        ],
        [
          "radius",
          (): boolean =>
            nclose(
              AutoMovieEngineFraming.framedBoxOf(rest).radius,
              Math.hypot(101, 21) / 2,
            ),
        ],
      ]), { min: true, max: true, base: true, height: true, radius: true }, "the box is the unit's transformed bounds, padded and raised");

    const fallback: ReturnType<typeof AutoMovieEngineFraming.formationMemberExtent> =
      AutoMovieEngineFraming.formationMemberExtent(UNIT, []);
    // The whole extent is compared, so any field beside the two bounds is a
    // difference: the stand-in stands from the ground to its documented height.
    assert.deepEqual(fallback, { min: 0, max: AutoMovieEngineDefaultSubjectHeight }, "an unsupplied member model takes the documented stand-in height");

    assert.deepEqual(namedFacts([
        ["theUnitReads", (): boolean => sees(lens({ x: 45, y: 1, z: 30 }), rest)],
        [
          "theCentroidDoesNot",
          (): boolean => seesCentroid(lens({ x: 45, y: 1, z: 30 })),
        ],
      ]), { theUnitReads: true, theCentroidDoesNot: false }, "the frame that holds a flank reads the unit the centroid cannot");

    assert.deepEqual(namedFacts([
        [
          "theUnitReads",
          (): boolean => sees(lens({ x: 0, y: 0.85, z: 10 }), rest, 5),
        ],
        [
          "theCentroidDoesNot",
          (): boolean => seesCentroid(lens({ x: 0, y: 0.85, z: 10 }), 5),
        ],
      ]), { theUnitReads: true, theCentroidDoesNot: false }, "a camera standing inside the unit reads it");

    assert.ok(sees(lens({ x: 0, y: 1, z: -100 }), rest) === false, "a camera pointed away from the unit reads nothing");

    const marched: ReturnType<typeof AutoMovieEngineFraming.formationSubjectBox> =
      boxAt(1, MARCH);
    assert.deepEqual(namedFacts([
        ["marched", (): boolean => nclose(marched.min.x, rest.min.x + 500)],
        ["heldItsDepth", (): boolean => nclose(marched.max.z, rest.max.z)],
        ["atRestItReads", (): boolean => sees(lens({ x: 0, y: 1, z: 60 }), rest)],
        [
          "marchedItDoesNot",
          (): boolean => sees(lens({ x: 0, y: 1, z: 60 }), marched),
        ],
      ]), {
        marched: true,
        heldItsDepth: true,
        atRestItReads: true,
        marchedItDoesNot: false,
      }, "a cue moves the box the camera is graded against");

    const withScout: ReturnType<typeof AutoMovieEngineFraming.unionSubjectBoxes> =
      AutoMovieEngineFraming.unionSubjectBoxes([
        rest,
        AutoMovieEngineFraming.pointSubjectBox({ x: 0, y: 0, z: -30 }, MEMBER),
      ]);
    assert.deepEqual(namedFacts([
        ["union", (): boolean => withScout !== null],
        ["reachedTheScout", (): boolean => nclose(withScout!.min.z, -30)],
        ["keptTheLine", (): boolean => nclose(withScout!.max.x, 50.5)],
        [
          "widerThanTheLineAlone",
          (): boolean =>
            AutoMovieEngineFraming.framedBoxOf(withScout!).radius >
            AutoMovieEngineFraming.framedBoxOf(rest).radius,
        ],
      ]), {
        union: true,
        reachedTheScout: true,
        keptTheLine: true,
        widerThanTheLineAlone: true,
      }, "a group's box is the union of what its members occupy");
  });
});

describe("AutoMovieEngineFraming.nodeSubjectExtent", (): void => {
  const NODE: string = "civic/west-facade";

  /** The facade runs 60 m along +X, stands 24 m, and is 2 m thick. */
  const WIDTH: number = 60;

  const HEIGHT: number = 24;

  const DEPTH: number = 2;

  const FOV_Y: number = 40;

  const ASPECT: number = 16 / 9;

  const HALF_Y: number = Math.tan(((FOV_Y / 2) * Math.PI) / 180);

  const HALF_X: number = HALF_Y * ASPECT;

  const {
    facade,
    meshFacade,
    worldBox,
    solve,
    grade,
    framesPoint,
    solvedDistance,
  }: ReturnType<typeof createFilmCameraWidthFixture> =
    createFilmCameraWidthFixture({
      node: NODE,
      width: WIDTH,
      height: HEIGHT,
      depth: DEPTH,
      fovY: FOV_Y,
      aspect: ASPECT,
      halfY: HALF_Y,
    });

  /** The facade's rest box: `x 0…60, y 0…24, z −1…1`. */
  const FACADE_BOX: IFilmCameraClearanceBox = {
    min: { x: 0, y: 0, z: -DEPTH / 2 },
    max: { x: WIDTH, y: HEIGHT, z: DEPTH / 2 },
  };

  /**
   * The box with every coordinate snapped to a micrometre, keeping every field
   * the box and its corners carry, so a whole-record comparison still sees any
   * field beside the two corners while tolerating rotation round-off.
   */
  function micrometres(box: IFilmCameraClearanceBox): IFilmCameraClearanceBox {
    return { ...box, min: snap(box.min), max: snap(box.max) };
  }

  /** One corner snapped to a micrometre, keeping every field it carries. */
  function snap(corner: IAutoMovieVector3): IAutoMovieVector3 {
    return {
      ...corner,
      x: Math.round(corner.x * 1e6) / 1e6,
      y: Math.round(corner.y * 1e6) / 1e6,
      z: Math.round(corner.z * 1e6) / 1e6,
    };
  }

  /**
   * A required node subject is framed and graded on the width its geometry
   * actually fills, at the place that geometry actually stands.
   *
   * The fixture's authored dimensions determine its corners and diagonal. A full
   * framing shows 1.15 extents, giving independently computed vertical and
   * horizontal pinhole fits. Pole-only framing is the negative control.
   *
   * Scenarios:
   *
   * 1. The fixture draws where it claims: the model's rest box runs `x 0…60, y 0…24,
   *    z −1…1`, so every number below is about a 60 m width and a 2 m depth
   *    measured off a 24 m height.
   * 2. Restated for the framing grammar, that box has its base at the middle of the
   *    mass and a radius of half its horizontal diagonal — not a base at the
   *    element origin and a radius of zero.
   * 3. A yawed element is boxed where it stands: a 90° set piece placed at `(100, 0,
   *    5)` fills `x 99…101, z −55…5`, which a vertical segment at a point could
   *    not express at all.
   * 4. The width decides the distance exactly where it demands the further stand.
   *    The measured solve stands at the horizontal fit rather than the smaller
   *    height-only fit, and it aims at the middle of the mass rather than at its
   *    corner.
   * 5. Sampled frustum intersection holds ten-centimetre probes near both ends of
   *    the facade; the height-only camera loses the far probe.
   * 6. Solve and grade agree. The facade reads at every contract sample under the
   *    camera the measured subject produced.
   * 7. The grade moved to where the geometry is rather than merely growing around
   *    the origin: a facade authored entirely away from its element origin is
   *    refused under the camera the height-only solve produced — that camera
   *    delivers a frame with none of the subject in it — and reads under the
   *    measured one.
   * 8. A wall delivered as an ingested mesh rather than as a generated primitive
   *    draws the same box, because the measurement reads vertices either way.
   * 9. Boundaries. A node with nothing to measure keeps the horizontally degenerate
   *    stand-in segment it always had, and a slab too thin to measure vertically
   *    keeps its real width while taking the stand-in height.
   *
   * Every box is compared as a whole record with its coordinates snapped to a
   * micrometre, so a field beside the two corners is a difference.
   *
   * @evidence contracts/development/common.md#meaningful-documentation The scenarios trace the rest and world boxes through width-driven framing, frustum probes, grading and the unmeasured and thin geometry controls.
   * @evidence contracts/development/testing.md#behavioral-verification The test measures authored primitives and mesh vertices, frames their node extents, and compares required body positions against the generated cameras. It exercises staged orientations, moved geometry and missing or degenerate extents.
   * @evidence contracts/development/testing.md#independent-expectations The authored facade is 60 metres wide, two deep and 24 high. A quarter turn about Y exchanges X and Z magnitudes, and the independent 1.15-span pinhole fit is determined by the larger projected extent. Height-only and offset geometry controls lose the documented probes.
   */
  test("a required node subject is framed and graded on the width its geometry actually fills, at the place that geometry actually stands", (): void => {
    const model: IAutoMovieModel = facade("facade-model", WIDTH / 2);
    const origin: IAutoMovieTransform = transform(0, 0, 0);
    const extent: ReturnType<typeof AutoMovieEngineFraming.computeModelRestExtent> =
      AutoMovieEngineFraming.computeModelRestExtent(model);

    // 1. the fixture draws what it claims.
    assert.deepEqual(extent === null ? null : micrometres(extent), FACADE_BOX, "the fixture draws a sixty metre facade two metres thick");

    // 2. restated for the framing grammar.
    const measured: ReturnType<typeof AutoMovieEngineFraming.framedBoxOf> = AutoMovieEngineFraming.framedBoxOf(
      worldBox(model, origin),
    );
    const RADIUS: number = Math.hypot(WIDTH, DEPTH) / 2;
    assert.deepEqual(namedFacts([
        [
          "baseAtTheMiddleOfTheMass",
          (): boolean => vclose(measured.base, { x: WIDTH / 2, y: 0, z: 0 }),
        ],
        ["heightUnchanged", (): boolean => nclose(measured.height, HEIGHT)],
        [
          "radiusIsHalfTheHorizontalDiagonal",
          (): boolean => nclose(measured.radius, RADIUS),
        ],
        [
          "andTheOldReadWasThirtyMetresOff",
          (): boolean => nclose(measured.base.x, 30),
        ],
      ]), {
        baseAtTheMiddleOfTheMass: true,
        heightUnchanged: true,
        radiusIsHalfTheHorizontalDiagonal: true,
        andTheOldReadWasThirtyMetresOff: true,
      }, "the framed box centres on the mass and carries its half diagonal");

    // 3. a yawed element is boxed where it stands.
    const yawed: IFilmCameraClearanceBox = worldBox(
      model,
      transform(100, 0, 5, yaw(90)),
    );
    assert.deepEqual(micrometres(yawed), {
        min: { x: 100 - DEPTH / 2, y: 0, z: 5 - WIDTH },
        max: { x: 100 + DEPTH / 2, y: HEIGHT, z: 5 },
      }, "a quarter-turned set piece fills the footprint its yaw gives it");

    // 4. the width decides the distance, and the aim moves to the mass.
    const measuredMove: IAutoMovieClip = solve(measured);
    const poleMove: IAutoMovieClip = solve({
      base: { x: 0, y: 0, z: 0 },
      height: HEIGHT,
    });
    const AIM_FRACTION_FULL: number = 0.5;
    const measuredAim: IAutoMovieVector3 = {
      x: WIDTH / 2,
      y: HEIGHT * AIM_FRACTION_FULL,
      z: 0,
    };
    const poleAim: IAutoMovieVector3 = {
      x: 0,
      y: HEIGHT * AIM_FRACTION_FULL,
      z: 0,
    };
    const verticalFit: number = (HEIGHT * 1.15) / 2 / HALF_Y;
    const horizontalFit: number = (RADIUS * 2 * 1.15) / 2 / HALF_X;
    assert.deepEqual(namedFacts([
        ["horizontalIsTheFurther", (): boolean => horizontalFit > verticalFit],
        [
          "measuredStandsAtTheHorizontalFit",
          (): boolean =>
            nclose(solvedDistance(measuredMove, measuredAim), horizontalFit, 1e-6),
        ],
        [
          "poleStandsAtTheVerticalFit",
          (): boolean =>
            nclose(solvedDistance(poleMove, poleAim), verticalFit, 1e-6),
        ],
      ]), {
        horizontalIsTheFurther: true,
        measuredStandsAtTheHorizontalFit: true,
        poleStandsAtTheVerticalFit: true,
      }, "the measured solve stands at the horizontal fit and the pole at the vertical one");

    // 5. the delivered frame is the difference.
    const nearEnd: IAutoMovieVector3 = { x: 0.5, y: HEIGHT / 2, z: 0 };
    const farEnd: IAutoMovieVector3 = { x: WIDTH - 0.5, y: HEIGHT / 2, z: 0 };
    assert.deepEqual(namedFacts([
        [
          "measuredHoldsTheNearEnd",
          (): boolean => framesPoint(measuredMove, nearEnd),
        ],
        [
          "measuredHoldsTheFarEnd",
          (): boolean => framesPoint(measuredMove, farEnd),
        ],
        ["poleHoldsTheNearEnd", (): boolean => framesPoint(poleMove, nearEnd)],
        [
          "poleLosesTheFarEnd",
          (): boolean => framesPoint(poleMove, farEnd) === false,
        ],
      ]), {
        measuredHoldsTheNearEnd: true,
        measuredHoldsTheFarEnd: true,
        poleHoldsTheNearEnd: true,
        poleLosesTheFarEnd: true,
      }, "the measured camera holds both ends and the height-only camera loses the far one");

    // 6. solve and grade agree on the subject that was framed.
    const graded: IFilmFacadeGrade = grade(model, origin, measuredMove);
    assert.deepEqual(namedFacts([
        [
          "readEverySample",
          (): boolean =>
            graded.readable.every((count: number): boolean => count === 1),
        ],
        ["sampledThrice", (): boolean => graded.readable.length === 3],
        ["notRefused", (): boolean => graded.refused === false],
      ]), { readEverySample: true, sampledThrice: true, notRefused: true }, "the facade reads at every contract sample under the camera solved for it");

    // 7. the grade follows the geometry rather than growing around the origin.
    const remote: IAutoMovieModel = facade("remote-facade-model", 100);
    const remoteMeasured: ReturnType<typeof AutoMovieEngineFraming.framedBoxOf> = AutoMovieEngineFraming.framedBoxOf(
      worldBox(remote, origin),
    );
    const remotePole: IFilmFacadeGrade = grade(
      remote,
      origin,
      solve({ base: { x: 0, y: 0, z: 0 }, height: HEIGHT }),
    );
    const remoteSolved: IFilmFacadeGrade = grade(
      remote,
      origin,
      solve(remoteMeasured),
    );
    assert.deepEqual(namedFacts([
        [
          "drawnAwayFromTheOrigin",
          (): boolean => nclose(remoteMeasured.base.x, 100),
        ],
        [
          "poleReadsAtNoSample",
          (): boolean =>
            remotePole.readable.every((c: number): boolean => c === 0),
        ],
        ["poleIsRefused", (): boolean => remotePole.refused],
        [
          "measuredReadsEverySample",
          (): boolean =>
            remoteSolved.readable.every((c: number): boolean => c === 1),
        ],
        ["measuredIsNotRefused", (): boolean => remoteSolved.refused === false],
      ]), {
        drawnAwayFromTheOrigin: true,
        poleReadsAtNoSample: true,
        poleIsRefused: true,
        measuredReadsEverySample: true,
        measuredIsNotRefused: true,
      }, "a facade built away from its origin is refused where it is not, and reads where it is");

    // 8. an ingested mesh is measured on the same terms as a generated primitive.
    const meshExtent: ReturnType<typeof AutoMovieEngineFraming.computeModelRestExtent> =
      AutoMovieEngineFraming.computeModelRestExtent(
        meshFacade("mesh-facade-model", WIDTH / 2),
      );
    assert.deepEqual(meshExtent === null ? null : micrometres(meshExtent), FACADE_BOX, "a mesh wall draws the same box its primitive twin does");

    // 9. boundaries: nothing to measure, and nothing vertical to measure.
    const standIn: ReturnType<typeof AutoMovieEngineFraming.nodeSubjectExtent> = AutoMovieEngineFraming.nodeSubjectExtent(
      null,
      null,
    );
    assert.deepEqual(micrometres(standIn), { min: { x: 0, y: 0, z: 0 }, max: { x: 0, y: 1.7, z: 0 } }, "a node with nothing to measure keeps the degenerate stand-in segment");
    const rigOnly: ReturnType<typeof AutoMovieEngineFraming.nodeSubjectExtent> = AutoMovieEngineFraming.nodeSubjectExtent(
      null,
      1.9,
    );
    assert.deepEqual(micrometres(rigOnly), { min: { x: 0, y: 0, z: 0 }, max: { x: 0, y: 1.9, z: 0 } }, "a rig span stands in for a height without inventing a width");
    const thin: ReturnType<typeof AutoMovieEngineFraming.nodeSubjectExtent> = AutoMovieEngineFraming.nodeSubjectExtent(
      {
        min: { x: 0, y: 4, z: -WIDTH / 2 },
        max: { x: WIDTH, y: 4.02, z: WIDTH / 2 },
      },
      null,
    );
    assert.deepEqual(micrometres(thin), {
        min: { x: 0, y: 4, z: -WIDTH / 2 },
        max: { x: WIDTH, y: 5.7, z: WIDTH / 2 },
      }, "a slab too thin to measure vertically keeps the width it draws");
  });
});

describe("AutoMovieEngineFraming.computeModelRestExtent", (): void => {
  const { height: HEIGHT, model, part, skeleton } = cameraSubjectExtentFixture;

  /**
   * Portable part bounds include geometry beyond the skeleton's extreme joints,
   * which a subject-height consumer needs for full-body framing.
   *
   * The authored model places its floor at zero and crown at 1.72 metres, while
   * the joints span 0.24 to 0.92 of that height. A local band calculation
   * illustrates the consequence using the public framing fractions; it does not
   * call the camera compiler or independently verify those fraction tables.
   *
   * Scenarios:
   *
   * 1. The rig measurement returns the joint span, 0.680 of the figure, and is
   *    documented as such rather than quietly corrected.
   * 2. The drawn extent returns the real figure: floor at 0, crown at 1.72.
   * 3. The local full-framing band derived from joint span excludes more than one
   *    quarter of the model's height, while the band derived from its part extent
   *    covers floor and crown.
   * 4. A model with no skeleton still measures, since a prop is framed too.
   * 5. A model with no parts measures nothing and returns null, leaving the caller's
   *    own fallback in charge instead of inventing a height.
   *
   * @evidence contracts/development/common.md#meaningful-documentation The scenarios distinguish measured joint span, portable visible height, the implied framing band, a prop and missing parts.
   * @evidence contracts/development/testing.md#behavioral-verification The test reads skeleton and model-rest measurements directly and computes an illustrative band from the returned sizes. It repeats the extent calculation for a skeletonless prop and empty parts.
   * @evidence contracts/development/testing.md#independent-expectations The fixture places floor and crown at zero and 1.72 metres while joints cover 0.24 through 0.92 of that height. Their 0.68 fraction must differ from visible height. Substituting each into the public framing fractions determines the illustrative floor and crown coverage.
   */
  test("portable part bounds include geometry beyond the skeleton's extreme joints, which a subject-height consumer needs for full-body framing", (): void => {
    const jointSpan: number = AutoMovieEngineFraming.computeRestHeight(
      skeleton(),
    );
    const extent: ReturnType<typeof AutoMovieEngineFraming.computeModelRestExtentY> =
      AutoMovieEngineFraming.computeModelRestExtentY(model());

    assert.ok(nclose(jointSpan, HEIGHT * 0.68, 1e-9), "the rig measurement is the joint span, not the figure");
    assert.deepEqual(namedFacts([
        ["extentMeasured", (): boolean => extent !== null],
        [
          "floorAtZero",
          // The null check is restated because the narrowing the first fact
          // performs does not reach inside this closure.
          (): boolean => extent !== null && nclose(extent.min, 0, 1e-9),
        ],
        [
          "crownAtHeight",
          // Same restated guard, for the same reason.
          (): boolean => extent !== null && nclose(extent.max, HEIGHT, 1e-9),
        ],
      ]), { extentMeasured: true, floorAtZero: true, crownAtHeight: true }, "the drawn extent is the figure, floor to crown");

    // The band a `full` shot shows, in world Y, given a base at the ground.
    function band(height: number): { low: number; high: number } {
      const visible: number = height * AutoMovieEngineFramingHeightFraction.full;
      const aim: number = height * AutoMovieEngineFramingAimFraction.full;
      return { low: aim - visible / 2, high: aim + visible / 2 };
    }
    const fromJoints: ReturnType<typeof band> = band(jointSpan);
    const fromExtent: ReturnType<typeof band> = band(extent?.max ?? 0);
    assert.deepEqual(namedFacts([
        ["jointsCropTheCrown", (): boolean => fromJoints.high < HEIGHT],
        ["extentHoldsTheCrown", (): boolean => fromExtent.high >= HEIGHT],
        ["extentHoldsTheFloor", (): boolean => fromExtent.low <= 0],
        [
          "cropIsAboutAQuarter",
          (): boolean => (HEIGHT - fromJoints.high) / HEIGHT > 0.25,
        ],
      ]), {
        jointsCropTheCrown: true,
        extentHoldsTheCrown: true,
        extentHoldsTheFloor: true,
        cropIsAboutAQuarter: true,
      }, "framing from the joint span crops the actor's head, framing from the extent does not");

    const prop: IAutoMovieModel = {
      ...model(),
      parts: [
        part("crate", null, { type: "box", width: 1, height: 2, depth: 1 }, 1),
      ],
      skeleton: null,
    };
    const propExtent: ReturnType<
      typeof AutoMovieEngineFraming.computeModelRestExtentY
    > = AutoMovieEngineFraming.computeModelRestExtentY(prop);
    assert.deepEqual(namedFacts([
        ["propMeasured", (): boolean => propExtent !== null],
        [
          "propFloorAtZero",
          // The null check is restated because the narrowing the first fact
          // performs does not reach inside this closure.
          (): boolean => propExtent !== null && nclose(propExtent.min, 0, 1e-9),
        ],
        [
          "propCrownAtTwo",
          // Same restated guard, for the same reason.
          (): boolean => propExtent !== null && nclose(propExtent.max, 2, 1e-9),
        ],
      ]), { propMeasured: true, propFloorAtZero: true, propCrownAtTwo: true }, "a rigless prop measures from its own geometry");
    assert.equal(AutoMovieEngineFraming.computeModelRestExtentY({ ...model(), parts: [] }), null, "a model with nothing drawn measures nothing");
  });
});

describe("AutoMovieEngineFraming.computeModelRestExtent", (): void => {
  const { height: HEIGHT, model, transform } = cameraSubjectExtentFixture;

  /**
   * Rest extents visit the complete placed vertices of every part.
   *
   * Scenarios:
   *
   * 1. A mirrored mesh rides the spine in the rest pose and a second mesh is
   *    already in model space. Each contributes different extrema.
   * 2. The first mesh's trailing incomplete vertex leaves the box unchanged.
   * 3. Measuring the box reads no triangle index data.
   *
   * @evidence contracts/development/common.md#meaningful-documentation The scenarios describe rest placement, incomplete triples, and the vertex-only bounds read.
   * @evidence contracts/development/testing.md#behavioral-verification The public rest extent measures two authored meshes and a counted triangle-index accessor observes unused topology.
   * @evidence contracts/development/testing.md#independent-expectations The mirrored vertices span X from -1 to 5 and reach 4 metres above the spine base in Y. The unbound mesh extends the lows to X -5, Y 0, Z 0.
   */
  test("rest extents visit the complete placed vertices of every part", (): void => {
    let indexReads: number = 0;
    const figure: IAutoMovieModel = model();
    const bound: IAutoMovieModelPart = {
      ...figure.parts[0]!,
      attachedBone: "spine",
      transform: {
        ...transform(2),
        translation: { x: 1, y: 2, z: 3 },
        scale: { x: -2, y: 1, z: 1 },
      },
      geometry: {
        type: "mesh",
        mesh: {
          positions: [0, 0, 0, 1, 2, 3, -2, -1, 1, 100, 100],
          normals: null,
          uvs: null,
          skin: null,
          get indices(): number[] {
            ++indexReads;
            return [0, 1, 2];
          },
        },
      },
    };
    const unbound: IAutoMovieModelPart = {
      ...figure.parts[1]!,
      attachedBone: null,
      transform: null,
      geometry: {
        type: "mesh",
        mesh: {
          positions: [-5, 0, 1, 0, 1, 0, 2, 3, 2],
          normals: null,
          uvs: null,
          skin: null,
          indices: null,
        },
      },
    };
    const extent: ReturnType<typeof AutoMovieEngineFraming.computeModelRestExtent> =
      AutoMovieEngineFraming.computeModelRestExtent({
        ...figure,
        parts: [bound, unbound],
      });
    assert.ok(extent !== null &&
        vclose(extent.min, { x: -5, y: 0, z: 0 }, 1e-9) &&
        vclose(extent.max, { x: 5, y: 4 + HEIGHT * 0.68, z: 6 }, 1e-9), "the box covers both placed meshes and ignores the partial vertex");
    assert.equal(indexReads, 0, "extents leave triangle topology unread");
  });
});
