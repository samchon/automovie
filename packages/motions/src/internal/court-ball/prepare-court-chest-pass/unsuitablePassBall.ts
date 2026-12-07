import {
  AutoMovieMotionHumanRefusal,
} from "../../../law/AutoMovieMotionHumanRefusal";

/** Explain which ball the chest pass can deliver. */
export function unsuitablePassBall(subject: string): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "affordance",
    axis: "prop",
    value: subject,
    reason: "the chest pass needs a held, drag-free sphere gripped at its centre",
    fix: "take hold of a sports ball with a grip site at its collider centre",
  });
}
