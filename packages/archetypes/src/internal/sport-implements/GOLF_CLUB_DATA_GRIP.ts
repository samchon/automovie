import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";

import { GOLF_CLUB_DATA_RANDA } from "./GOLF_CLUB_DATA_RANDA";
import { GOLF_CLUB_DATA_UNREAD } from "./GOLF_CLUB_DATA_UNREAD";

/**
 * The grip's band, every club alike: under the rule's limit, its size unread.
 */
export const GOLF_CLUB_DATA_GRIP: IAutoMovieArchetypeBand = AutoMovieArchetypeBand.metres(
  0.02,
  0.024,
  `${GOLF_CLUB_DATA_RANDA}, 2.3b(iii): the grip at most 1.75 in across; the band inside it ${GOLF_CLUB_DATA_UNREAD}`,
  true,
);
