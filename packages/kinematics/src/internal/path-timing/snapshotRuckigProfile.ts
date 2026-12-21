import type { IGeneralJerkProfile } from "./IGeneralJerkProfile";
import type { IRuckigProfileDraft } from "./IRuckigProfileDraft";

/** Snapshot a verified Ruckig profile working buffer into an immutable profile record. */
export function snapshotRuckigProfile(draft: IRuckigProfileDraft): IGeneralJerkProfile {
  return {
    duration: draft.tSum[6],
    t: [draft.t[0], draft.t[1], draft.t[2], draft.t[3], draft.t[4], draft.t[5], draft.t[6]],
    tSum: [draft.tSum[0], draft.tSum[1], draft.tSum[2], draft.tSum[3], draft.tSum[4], draft.tSum[5], draft.tSum[6]],
    j: [draft.j[0], draft.j[1], draft.j[2], draft.j[3], draft.j[4], draft.j[5], draft.j[6]],
    a: [draft.a[0], draft.a[1], draft.a[2], draft.a[3], draft.a[4], draft.a[5], draft.a[6], draft.a[7]],
    v: [draft.v[0], draft.v[1], draft.v[2], draft.v[3], draft.v[4], draft.v[5], draft.v[6], draft.v[7]],
    p: [draft.p[0], draft.p[1], draft.p[2], draft.p[3], draft.p[4], draft.p[5], draft.p[6], draft.p[7]],
    pf: draft.pf,
    vf: draft.vf,
    af: draft.af,
    direction: draft.direction,
  };
}
