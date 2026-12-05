import type { IAutoMovieMotionHumanMutual } from "@automovie/interface";

/**
 * A judo throw's first half: the thrower (`tori`) takes the grip and the
 * receiver (`uke`) is drawn off balance forward at once. As far as kinematics
 * goes: the thrower's turning entry, the body carried over the hip and its
 * fall are set by the forces of the throw, the force-determined follow-up's.
 * Register `judoGrip` and `judoBroken` with it.
 *
 * The grip is held 2 s and the receiver held off balance 1 s (`judoGrip`,
 * `judoBroken`, provisional); the throw's own timing is the force input's; a
 * judo match or a demonstration.
 */
export const humanPartnerJudoThrow: IAutoMovieMotionHumanMutual<object, JudoThrow> = {
  name: "judoThrow",
  roles: ["tori", "uke"],
  act: (
    role: JudoThrowRole,
    _params: object,
    cast: Readonly<Record<CastEntryItem, string>>,
  ): IAutoMovieMotionHumanMutual.IAct =>
    role === "tori"
      ? { name: "judoGrip", params: { partner: cast.uke } }
      : { name: "judoBroken", params: { partner: cast.tori } },
};

/**
 * The alternatives of `CastEntryItem`'s site.
 */
type CastEntryItem = "tori" | "uke";

/**
 * The alternatives of `JudoThrowRole`'s site.
 */
type JudoThrowRole = "tori" | "uke";

/**
 * The alternatives of `JudoThrow`'s site.
 */
type JudoThrow = "tori" | "uke";
