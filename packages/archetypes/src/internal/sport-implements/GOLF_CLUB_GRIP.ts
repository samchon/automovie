import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";

import { GOLF_CLUB_RANDA_SOURCE } from "./GOLF_CLUB_RANDA_SOURCE";
import { MAKER_UNREAD_SOURCE } from "./MAKER_UNREAD_SOURCE";

/**
 * The grip's band, every club alike: under the rule's limit, its size unread.
 */
export const GOLF_CLUB_GRIP: IAutoMovieArchetypeBand = AutoMovieArchetypeBand.metres(
  0.02,
  0.024,
  `${GOLF_CLUB_RANDA_SOURCE}, 2.3b(iii): the grip at most 1.75 in across; the band inside it ${MAKER_UNREAD_SOURCE}`,
  true,
);
