import type {
  IAutoMovieContactReceipt,
  IAutoMoviePhysicalFrame,
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalSegmentState,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalSimulationInput,
  IAutoMoviePoses,
  IAutoMoviePreparePhysicalGeometry,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import {
  AutoMovieEnginePhysicalCoupledTargetError,
} from "../../physics/AutoMovieEnginePhysicalCoupledTargetError";
import type {
  AutoMovieEnginePhysics,
} from "../../physics/AutoMovieEnginePhysics";
import type {
  IAutoMovieEnginePhysicalBinding,
} from "../../physics/IAutoMovieEnginePhysicalBinding";
import {
  preparePhysicalContactBindingAdmission,
} from "../physical-contact-targets/preparePhysicalContactBindingAdmission";
import {
  preparePhysicalTargetVelocity,
} from "../physical-contact-targets/preparePhysicalTargetVelocity";
import {
  prepareFitPhysicalCoupledTargetGroup,
} from "../physical-contact-tracking/prepareFitPhysicalCoupledTargetGroup";
import {
  preparePhysicalGeometryContact,
} from "../physical-geometry/preparePhysicalGeometryContact";
import {
  preparePhysicalGeometryShape,
} from "../physical-geometry/preparePhysicalGeometryShape";
import {
  preparePhysicalContactSupportGoals,
} from "../physical-support-planning/preparePhysicalContactSupportGoals";
import {
  preparePlanPhysicalContactTargets,
} from "../physical-support-planning/preparePlanPhysicalContactTargets";
import type {
  IBindPhysicalKinematicFrameBody,
} from "./IBindPhysicalKinematicFrameBody";
import type {
  IBindPhysicalKinematicFrameContact,
} from "./IBindPhysicalKinematicFrameContact";
import type {
  IBindPhysicalKinematicFrameFit,
} from "./IBindPhysicalKinematicFrameFit";
import type {
  IBindPhysicalKinematicFrameGroup,
} from "./IBindPhysicalKinematicFrameGroup";

export function prepareBindPhysicalKinematicFrame(
  input: IAutoMoviePhysicalSimulationInput.IInput,
  geometry: IAutoMoviePreparePhysicalGeometry.IQueries,
  profiles: Record<string, IAutoMoviePhysicalProfile> = Object.fromEntries(
    input.bodies.map(
      (
        body: IAutoMoviePhysicalSimulationInput.IBody,
      ): [string, IAutoMoviePhysicalProfile] => [body.id, body.profile],
    ),
  ),
  coupling?: IAutoMovieEnginePhysicalBinding.ICoupledTargetRun,
): (
  step: number,
  frame: IAutoMoviePhysicalFrame,
  previous: IAutoMoviePhysicalFrame | undefined,
) => AutoMovieEnginePhysics.IBindPhysicalKinematicFrameResult {
  const floor: number = input.floor - input.contactTolerance!;
  const velocityBetween = preparePhysicalTargetVelocity(
    input.rate,
  );
  const prepared: readonly IBindPhysicalKinematicFrameBody[] =
    input.bodies.map((body): IBindPhysicalKinematicFrameBody => ({
      body,
      supports: preparePhysicalContactSupportGoals(
        body,
        input.floor,
        input.contactTolerance!,
        input.rate,
      ),
      plan: preparePlanPhysicalContactTargets({
        body: body.id,
        profiles,
        selfAvoidance: body.selfAvoidance,
        geometry,
        floor,
      }),
      // Each contact binding's two colliders, by the step that binds them.
      contacts: body.targets.map((target) =>
        (target.bindings ?? []).flatMap(
          (binding): IBindPhysicalKinematicFrameContact[] => {
            if (binding.kind !== "contact") return [];
            const source: IAutoMoviePhysicalShape = body.profile.segments
              .find(
                (segment: IAutoMoviePhysicalSegment): boolean =>
                  segment.bone === binding.source.bone,
              )!
              .shapes.find(
                (shape: IAutoMoviePhysicalShape): boolean =>
                  shape.id === binding.source.shape,
              )!;
            const other: IAutoMoviePhysicalShape = profiles[
              binding.target.body
            ]!.segments.find(
              (segment: IAutoMoviePhysicalSegment): boolean =>
                segment.bone === binding.target.bone,
            )!.shapes.find(
              (shape: IAutoMoviePhysicalShape): boolean =>
                shape.id === binding.target.shape,
            )!;
            const a = { body: body.id, bone: binding.source.bone, shape: source };
            const b = { body: binding.target.body, bone: binding.target.bone, shape: other };
            return [{
              source: a,
              target: b,
              contact: preparePhysicalGeometryContact(
                geometry,
                preparePhysicalGeometryShape(geometry, a),
                preparePhysicalGeometryShape(geometry, b),
              ),
            }];
          },
        ),
      ),
    }));
  const prepareAdmission = coupling === undefined
    ? undefined
    : preparePhysicalContactBindingAdmission(input.bodies);
  const groups:
    | readonly (readonly IBindPhysicalKinematicFrameGroup[] | undefined)[]
    | undefined = coupling?.schedule.map((scheduled, step) =>
    scheduled?.map((group): IBindPhysicalKinematicFrameGroup => {
      const refused: boolean =
        group.step !== step ||
        group.bodies.some(
          (body: IAutoMoviePhysicalSimulationInput.IBody): boolean =>
            !input.bodies.includes(body) ||
            body.targets[step]?.coupledGroup !== group.group,
        );
      return {
        group,
        refused,
        fit: refused
          ? undefined
          : prepareFitPhysicalCoupledTargetGroup(
              group,
              { scene: input, geometry, floor },
              prepareAdmission!,
            ),
        members: group.bodies.map(
          (body): IBindPhysicalKinematicFrameBody =>
            prepared[input.bodies.indexOf(body)]!,
        ),
      };
    }),
  );
  return (
    step: number,
    frame: IAutoMoviePhysicalFrame,
    previous: IAutoMoviePhysicalFrame | undefined,
  ): AutoMovieEnginePhysics.IBindPhysicalKinematicFrameResult => {
  /*
   * Evaluate one frame's coupled and ordinary relationships against the same
   * pre-binding snapshot. Geometric receipts retain null impulse.
   */
    const actual: IAutoMoviePhysicalFrame["bodies"] = frame.bodies;
    const t: number = step / input.rate;
    const fits: IBindPhysicalKinematicFrameFit[] | undefined =
    groups?.[step]?.map(
        ({
          group,
          refused,
          fit,
          members,
        }): IBindPhysicalKinematicFrameFit => {
          if (refused)
            throw new AutoMovieEnginePhysicalCoupledTargetError({
              step,
              group: group.group,
              members: group.members,
              kind: "refused",
              reason: "declaration",
              detail:
                "The admitted group does not match this frame's authored targets.",
            });
          return fit!({
            actual,
            members: members.map(
              ({
                body,
                supports,
              }): Parameters<
                ReturnType<typeof prepareFitPhysicalCoupledTargetGroup>
              >[0]["members"][number] => {
                const target: IAutoMoviePhysicalSimulationInput.ITarget =
                  body.targets[step]!;
                return {
                  body: body.id,
                  target,
                  supports: supports(target, t, step),
                };
              },
            ),
          });
        },
      );

    const bodies: IAutoMoviePhysicalFrame["bodies"] = Object.assign(
      Object.create(null),
      actual,
    );
    for (const { body, supports, plan } of prepared) {
      const target: IAutoMoviePhysicalSimulationInput.ITarget =
      body.targets[step]!;
      const coupled: IAutoMoviePoses | undefined = fits
      ?.filter(
        (fit: IBindPhysicalKinematicFrameFit): boolean =>
          Object.hasOwn(fit.targets, body.id),
      )
      .at(-1)?.targets[body.id];
      if (target.coupledGroup !== undefined && coupled === undefined)
      throw new AutoMovieEnginePhysicalCoupledTargetError({
        step,
        group: target.coupledGroup ?? "",
        members: [body.id],
        kind: "refused",
        reason: "declaration",
        detail: "The frame requires an admitted coupled target group.",
      });
      if (
      coupled === undefined &&
      !target.bindings?.length &&
      !target.pointBounds?.length &&
      !body.selfAvoidance
    )
      continue;
      const planned: IAutoMoviePoses =
      coupled ??
      plan({
        targets: target.segments,
        actual,
        bindings: target.bindings ?? [],
        pointBounds: target.pointBounds,
        supports: supports(target, t, step),
      }).targets;
      bodies[body.id] = Object.fromEntries(
      Object.entries(planned).map(
        ([bone, pose]: [string, IAutoMovieRigidTransform]): [
          string,
          IAutoMoviePhysicalSegmentState,
        ] => {
          const sampled: ReturnType<typeof velocityBetween> =
            velocityBetween(previous?.bodies[body.id]?.[bone] ?? pose, pose);
          return [
            bone,
            {
              ...pose,
              velocity: sampled.velocity,
              angularVelocity: sampled.angularVelocity,
            },
          ];
        },
      ),
    );
    }
    const contacts: IAutoMovieContactReceipt[] = [];
    for (const body of prepared)
    for (const { source, target, contact } of body.contacts[step]!) {
      const receipt: IAutoMovieContactReceipt | null = contact(
        bodies[source.body]![source.bone]!,
        bodies[target.body]![target.bone]!,
        frame.time,
      );
      if (
        receipt &&
        !contacts.some((found): boolean => found.id === receipt.id)
      )
        contacts.push(receipt);
    }
    return {
    frame: { ...frame, bodies },
    contacts,
    ...(fits === undefined
      ? {}
      : {
          fits: fits.map(
            (fit: IBindPhysicalKinematicFrameFit) =>
              fit.report,
          ),
        }),
  };
  };
}
