import {
  prepareStaggerPendulumEntry,
} from "../stagger-pendulum-entry/prepareStaggerPendulumEntry";

/*
 * A stagger's admission: the push it reads and the recovery steps that catch
 * it, or none.
 *
 * The push is read where its source is as the plan begins, the causal read a
 * reaction makes (`ReactionSource`). The recovery is `staggerRecover`'s, whose
 * legs admit each step in closed form (`staggerAdmission`); a push no `STEPS`
 * recovery steps catch has no recovery, and `stagger` refuses it with the
 * fastest push this body catches that way, while `perturb` reads it as a fall.
 */
/**
 * The prepared entry geometry `staggerPendulumEntry.prepare` returns.
 */
export type StaggerFixedEntry = ReturnType<typeof prepareStaggerPendulumEntry>;
