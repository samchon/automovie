import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";

/** Give the last look that read the balance: this one, or the one before it that it names. */
export function balancedLook(
  look: AutoMovieKinematicsBaseChecking.ILast | null,
): AutoMovieKinematicsBaseChecking.ILast | null {
  return look?.supported === undefined ? look : look.supported;
}
