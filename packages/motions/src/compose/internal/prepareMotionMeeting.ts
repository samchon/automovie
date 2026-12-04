import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionCoupling,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanTarget,
  IAutoMovieMotionJointTiming,
  IAutoMovieMotionMeeting,
  IAutoMovieMotionMeetingKind,
  IAutoMovieMotionMeetingRole,
  IAutoMovieMotionMeetingTiming,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanFrameLocal } from "../../posture/internal/prepareHumanFrameLocal";
import type { IAgreeMotionJointTimingRole } from "../../internal/authored-motion-timing/IAgreeMotionJointTimingRole";
import { agreeMotionJointTiming } from "../../internal/authored-motion-timing/agreeMotionJointTiming";
import { prepareHumanTargetFallback } from "./prepareHumanTargetFallback";

/*
 * The meeting of a mutual action.
 * Parameter kind: The kind.
 * Returns: The meeting at the roles present, in any order, each from the second
 * it sets out (`start`), the film second a role without its own start sets out
 * at, and the film seconds it holds over, its natural instants when absent.
 * A `participant` refusal on `roles` with the kind's
 * range of roles, with no role or more roles than the kind has; on `role`
 * listing the kind's roles, for a role it does not name; and a `parameter`
 * refusal on `window` when the window ends before the contact can be made.
 */
export function prepareMotionMeeting(
  kind: IAutoMovieMotionMeetingKind,
): (
  roles: readonly IAutoMovieMotionMeetingRole[],
  context: IAutoMovieMotionMeeting.IOfContext,
  window?: IAutoMovieMotionMeeting.IWindow,
) => IAutoMovieMotionMeeting {
  return (
    roles: readonly IAutoMovieMotionMeetingRole[],
    context: IAutoMovieMotionMeeting.IOfContext,
    window?: IAutoMovieMotionMeeting.IWindow,
  ): IAutoMovieMotionMeeting => met(kind, roles, context, window);
}

/*
 * A kind's meeting of the roles present.
 */
function met(
  kind: IAutoMovieMotionMeetingKind,
  roles: readonly IAutoMovieMotionMeetingRole[],
  context: IAutoMovieMotionMeeting.IOfContext,
  window?: IAutoMovieMotionMeeting.IWindow,
): IAutoMovieMotionMeeting {
  if (roles.length === 0 || roles.length > kind.roles.length)
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: "roles",
      value: roles.length,
      feasible: {
        kind: "range",
        minimum: 1,
        maximum: kind.roles.length,
        unit: "",
        whole: true,
      },
      reason: `a ${kind.name} meets ${kind.roles.length} roles at most and one at least, and ${roles.length} were given`,
      fix: `give between one and ${kind.roles.length} of its roles: ${kind.roles.join(", ")}`,
    });
  for (const role of roles)
    if (!kind.roles.includes(role.name))
      throw new AutoMovieMotionHumanRefusal({
        kind: "participant",
        axis: "role",
        value: role.name,
        feasible: {
          kind: "alternatives",
          values: [
            ...kind.roles.filter(
              (value: string, at: number, list: readonly string[]): boolean =>
                list.indexOf(value) === at,
            ),
          ],
        },
        reason: `a ${kind.name} has no role "${role.name}"; its roles are ${kind.roles.join(", ")}`,
        fix: "name one of the kind's roles",
      });
  const ordered: IAutoMovieMotionMeetingRole[] = [...roles].sort(
    (a: IAutoMovieMotionMeetingRole, b: IAutoMovieMotionMeetingRole): number =>
      a.name !== b.name
        ? a.name < b.name
          ? -1
          : 1
        : a.subject < b.subject
          ? -1
          : a.subject > b.subject
            ? 1
            : 0,
  );
  const solid: boolean = ordered.length === kind.roles.length;
  const floors: IAutoMovieVector3[] = ordered.map(
    (r: IAutoMovieMotionMeetingRole): IAutoMovieVector3 => ({
      x: r.posture.root.x,
      y: 0,
      z: r.posture.root.z,
    }),
  );
  const origin: IAutoMovieVector3 = AutoMovieEngineVector3.mean(floors);

  // From the first role toward the others: the second role of two, and
  // the middle of the rest when more meet, so no later role's place alone
  // turns the frame.
  const across: IAutoMovieVector3 =
    ordered.length < 2
      ? { x: 0, y: 0, z: 0 }
      : AutoMovieEngineVector3.subtract(
          AutoMovieEngineVector3.mean(floors.slice(1)),
          floors[0]!,
        );
  const frame: IAutoMovieMotionHumanFrame = {
    origin,
    yaw:
      AutoMovieEngineVector3.length(across) < 1e-9
        ? ordered[0]!.posture.yaw
        : (Math.atan2(across.x, across.z) * 180) / Math.PI,
  };
  const surfaces:
    | Record<string, IAutoMovieMotionMeetingKind.ISurface>
    | undefined = solid ? kind.surfaces?.(ordered) : undefined;
  let world: Record<string, IAutoMovieVector3>;
  let normals: Record<string, IAutoMovieVector3> | undefined;
  let turns: Record<string, number> | undefined;
  if (surfaces !== undefined) {
    const axes: IAutoMovieMotionHumanFrame = {
      origin: { x: 0, y: 0, z: 0 },
      yaw: frame.yaw,
    };
    world = {};
    normals = {};
    const turned: (world: IAutoMovieVector3) => IAutoMovieVector3 =
      prepareHumanFrameLocal(axes);
    for (const [name, surface] of Object.entries(surfaces)) {
      world[name] = surface.point;
      normals[name] = turned(surface.normal);
      if (surface.turn !== undefined) (turns ??= {})[name] = surface.turn;
    }
  } else if (solid && kind.place !== undefined) world = kind.place(ordered);
  else
    world = Object.fromEntries(
      Object.entries(kind.contacts).map(
        ([name, place]: [string, IAutoMovieMotionHumanTarget.IDefault]): [
          string,
          IAutoMovieVector3,
        ] => [
          name,
          AutoMovieEngineVector3.mean(
            ordered.map(
              (r: IAutoMovieMotionMeetingRole): IAutoMovieVector3 =>
                prepareHumanTargetFallback(r.body, place)(r.posture).point,
            ),
          ),
        ],
      ),
    );
  // The instants are agreed as three phases ending at `ready`, `stroke` and
  // `relax` (`agreeMotionJointTiming`, the one agreement a mutual act's
  // phases use): the contact waits for the latest role's own arrival from the
  // second it sets out, and the dwell lasts the longest any role needs.
  // Every role names the three phases in one order, so the agreed phases are
  // these three in it.
  const [readied, struck, relaxed]: readonly IAutoMovieMotionJointTiming.IPhase[] =
    agreeMotionJointTiming(
      ordered.map(
        (r: IAutoMovieMotionMeetingRole): IAgreeMotionJointTimingRole => {
          const t: IAutoMovieMotionMeetingTiming = kind.timing(r, world);
          return {
            subject: r.subject,
            start: r.start ?? context.start,
            needs: [
              { name: "ready", least: t.ready },
              { name: "stroke", least: t.stroke - t.ready },
              { name: "relax", least: t.relax - t.stroke },
            ],
          };
        },
      ),
    ).phases;

  // A window moves the whole meeting later to its start and holds the
  // contact to its end.
  const shift: number =
    window?.start === undefined ? 0 : Math.max(0, window.start - struck!.end);
  const stroke: number = struck!.end + shift;
  if (window?.end !== undefined && window.end < stroke - 1e-9)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "window",
      value: window.end,
      feasible: { kind: "range", minimum: stroke, maximum: null, unit: "s" },
      reason: `the ${kind.name} cannot make its contact before ${stroke.toFixed(2)} s, so a window that ends at ${window.end.toFixed(2)} s holds nothing`,
      fix: "end the window later, or start the action earlier",
    });
  const instants: IAutoMovieMotionMeetingTiming = {
    ready: readied!.end + shift,
    stroke,
    relax: window?.end ?? relaxed!.end + shift,
  };
  const tabletop: IAutoMovieMotionMeeting.ITabletop | undefined =
    kind.tabletop?.(ordered, instants);

  // A coupling is the kind's, from the ordered roles, and only when every
  // role is present.
  const coupling: IAutoMovieMotionCoupling | undefined =
    solid && kind.couple !== undefined
      ? kind.couple(ordered, instants)
      : undefined;
  const local: (world: IAutoMovieVector3) => IAutoMovieVector3 =
    prepareHumanFrameLocal(frame);
  return {
    kind: kind.name,
    frame,
    ...(normals === undefined ? {} : { normals }),
    ...(turns === undefined ? {} : { turns }),
    ...(tabletop === undefined ? {} : { tabletop }),
    contacts: Object.fromEntries(
      Object.entries(world).map(
        ([name, point]: [string, IAutoMovieVector3]): [
          string,
          IAutoMovieVector3,
        ] => [name, local(point)],
      ),
    ),
    instants,
    roles: ordered.map(
      (
        r: IAutoMovieMotionMeetingRole,
      ): Pick<IAutoMovieMotionMeetingRole, "name" | "subject"> => ({
        name: r.name,
        subject: r.subject,
      }),
    ),
    solid,
    ...(coupling === undefined ? {} : { coupling }),
  };
}
