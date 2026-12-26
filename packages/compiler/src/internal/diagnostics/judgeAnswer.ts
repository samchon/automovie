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
 *
 * @param isWish Whether the whole statement is a wish. An answer can also be one by itself.
 */
export function judgeAnswer(
  { outcome, wish }: IAutoMovieStagingAnswer,
  isWish: boolean,
): IAutoMovieStagingAudit.State | null {
  if (isWish || wish === true) return null;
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
