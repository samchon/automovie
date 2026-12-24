import type {
  IAutoMovieMotionHumanBase as Base,
  IAutoMovieMotionHumanSupport as Support,
  IAutoMovieMotionTarget as Target,
} from "@automovie/interface";

export function stanceContact(
  contact: Support.IContact,
  on: Target | undefined,
): Base.ISupportContact<string> | undefined {
  const { part, kind, inset = 0, socket } = contact;
  if (kind !== "bear" || socket || part === "front") return undefined;
  const side = part.startsWith("left") ? "left" : "right";
  const effector: Base.ISupportEffector = part === "seat"
    ? { type: "pelvis", point: "seat" }
    : part === "back"
      ? { type: "back" }
      : part.endsWith("Hand")
        ? { type: "hand", side, surface: "palm" }
        : part.endsWith("Foot")
          ? { type: "foot", side, point: "ball" }
          : { type: "knee", side };
  if (contact.target !== "on") return { effector, target: contact.target };
  if (on?.kind !== "prop") return undefined;
  const sign: number = side === "left" ? 1 : -1;
  // The station supplies the origin. The support fitter resolves the
  // performer's dimensions along the entered lateral and forward axes.
  return {
    effector,
    target: {
      type: "proportional",
      of: { type: "site", entity: on.subject, site: on.point },
      x: effector.type === "hand"
        ? { shares: { shoulderHalfWidth: sign } }
        : effector.type === "foot" || effector.type === "knee"
          ? { shares: { hipHalfWidth: sign } }
          : undefined,
      z: inset ? { shares: { forearm: inset, hand: inset } } : undefined,
    },
  };
}
