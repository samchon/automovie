import type { IAutoMovieMotionHumanAffect } from "@automovie/interface";

import { GASP_RISE } from "./GASP_RISE";
import type { IAffectForm } from "./IAffectForm";
import { SNEEZE_BUILD } from "./SNEEZE_BUILD";
import { SNEEZE_BURST } from "./SNEEZE_BURST";
import { cough } from "./cough";
import { gasp } from "./gasp";
import { laugh } from "./laugh";
import { shiver } from "./shiver";
import { sigh } from "./sigh";
import { sneeze } from "./sneeze";
import { sob } from "./sob";
import { weep } from "./weep";
import { yawn } from "./yawn";

/** Each display's own length, the length it must exceed, and its pulses. */
export const AFFECT_FORMS: Readonly<
  Record<IAutoMovieMotionHumanAffect.Kind, IAffectForm>
> = {
  laugh: { length: 1.5, least: 0, pulses: laugh },
  sigh: { length: 3.5, least: 0, pulses: sigh },
  yawn: { length: 6, least: 0, pulses: yawn },
  cough: { length: 1.7, least: 0, pulses: cough },
  sneeze: {
    length: 2,
    least: SNEEZE_BURST / (1 - SNEEZE_BUILD),
    pulses: sneeze,
  },
  shiver: { length: 2, least: 0, pulses: shiver },
  sob: { length: 4, least: 0, pulses: sob },
  weep: { length: 6, least: 0, pulses: weep },
  gasp: { length: 1.5, least: GASP_RISE, pulses: gasp },
};
