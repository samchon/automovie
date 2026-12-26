import type {
  IAutoMovieStagingAnswer,
  IAutoMovieStagingAudit,
} from "@automovie/interface";

/**
 * Whether what was declared holds by one answer of a report, or `null` for a wish, whose
 * miss is no fault and which is therefore not judged.
 *
 * It is the only rule for this. The compilation makes an error of what fails here, and the
 * audit counts it as failed, so that neither passes what the other refuses. A relation, a
 * path, a limit of a rig or a distance that yielded to something stronger is missed as well.
 */
export function judgeAnswer(answer: IAutoMovieStagingAnswer, isWish: false): IAutoMovieStagingAudit.State;
export function judgeAnswer(answer: IAutoMovieStagingAnswer, isWish: boolean): IAutoMovieStagingAudit.State | null;
export function judgeAnswer(
  { outcome }: IAutoMovieStagingAnswer,
  isWish: boolean,
): IAutoMovieStagingAudit.State | null {
  if (isWish) return null;
  switch (outcome.type) {
    case "met":
      return "passed";
    case "impossible":
    case "nearest":
      return "failed";
    case "undecided":
    case "untested":
      return "unverified";
  }
}
