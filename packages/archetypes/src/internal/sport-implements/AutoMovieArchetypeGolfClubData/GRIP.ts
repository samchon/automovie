import { AutoMovieArchetypeBand } from "../../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../../core/IAutoMovieArchetypeBand";

import { RANDA } from "./RANDA";
import { UNREAD } from "./UNREAD";

/**
 * The grip's band, every club alike: under the rule's limit, its size unread.
 */
export const GRIP: IAutoMovieArchetypeBand = AutoMovieArchetypeBand.metres(
  0.02,
  0.024,
  `${RANDA}, 2.3b(iii): the grip at most 1.75 in across; the band inside it ${UNREAD}`,
  true,
);
