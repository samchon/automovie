import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeInstrument } from "../../music/AutoMovieArchetypeInstrument";

/*
 * How createInstrument builds the instruments a marching column carries:
 * a side drum and a bugle.
 */
export namespace MarchingConstruction {
  /*
   * The construction sizes no source read gives, metres, each an estimate no
   * act reads and no band declares: `tube`, a bugle's tube diameter; `flare`,
   * its bell's depth.
   */
  export const ESTIMATES: Readonly<IEstimates> = {
    tube: 0.013,
    flare: 0.06,
  };

  /*
   * A side drum standing on its bottom head: the shell as one cylinder of the
   * drawn diameter and depth.
   *
   * `head` is the batter head on top, the surface the sticks strike; `sling`
   * the hook on the shell's side at its top edge, where a sling or a carrier
   * holds it.
   * Parameter builder: The builder to fill.
   * Parameter d: The drawn dimensions.
   */
  export function sideDrum(builder: Builder, d: Drawn): void {
    const radius: number = d.diameter! / 2;
    const depth: number = d.depth!;
    builder.rod(
      "shell",
      radius,
      AutoMovieEngineVector3.create(0, 0, 0),
      AutoMovieEngineVector3.create(0, depth, 0),
      {
        color: "#a3262d",
      },
    );
    builder.affordance({
      id: "head",
      kind: "surface",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, depth, 0),
      ),
      extent: null,
      width: 2 * radius,
      depth: 2 * radius,
    });
    builder.affordance({
      id: "sling",
      kind: "hook",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(radius, depth, 0),
      ),
      extent: null,
    });
  }

  /*
   * A bugle lying on its side: two straight runs of tube along `X` joined at
   * both ends, the bell on the lower run's `+X` end and the mouthpiece on the
   * upper run's `-X` end.
   *
   * `grip` is the upper run's middle, where a hand holds it; `mouthpiece` the
   * mouthpiece's rim, a socket whose `+Y` points back out along `-X` toward the
   * lips.
   * Parameter builder: The builder to fill.
   * Parameter d: The drawn dimensions.
   */
  export function bugle(builder: Builder, d: Drawn): void {
    const length: number = d.length!;
    const bell: number = d.bell! / 2;
    const r: number = ESTIMATES.tube / 2;
    const y: number = bell;
    const back: number = -length / 2;
    const front: number = length / 2 - ESTIMATES.flare;
    const lower: number = -bell;
    const upper: number = bell;
    builder.rod(
      "run-lower",
      r,
      AutoMovieEngineVector3.create(back, y, lower),
      AutoMovieEngineVector3.create(front, y, lower),
      {
        color: BRASS,
      },
    );
    builder.rod(
      "run-upper",
      r,
      AutoMovieEngineVector3.create(back, y, upper),
      AutoMovieEngineVector3.create(front, y, upper),
      {
        color: BRASS,
      },
    );
    for (const [id, x] of [
      ["bend-back", back],
      ["bend-front", front],
    ] as const)
      builder.rod(
        id,
        r,
        AutoMovieEngineVector3.create(x, y, lower),
        AutoMovieEngineVector3.create(x, y, upper),
        { color: BRASS },
      );
    builder.rod(
      "bell",
      bell,
      AutoMovieEngineVector3.create(front, y, lower),
      AutoMovieEngineVector3.create(length / 2, y, lower),
      {
        color: BRASS,
      },
    );
    builder.affordance({
      id: "grip",
      kind: "handle",
      symmetry: "round",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create((back + front) / 2, y, upper),
        AutoMovieEngineVector3.create(0, 1, 0),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      extent: null,
      grip: "power",
    });
    builder.affordance({
      id: "mouthpiece",
      kind: "socket",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(back - r, y, upper),
        AutoMovieEngineVector3.create(-1, 0, 0),
        AutoMovieEngineVector3.create(0, 0, 1),
      ),
      extent: null,
    });
  }

  /** The `ESTIMATES`. */
  export interface IEstimates {
    tube: number;
    flare: number;
  }
}

/*
 * Brass.
 */
const BRASS: string = "#c9a227";

/*
 * The builder every construction fills.
 */
type Builder = AutoMovieArchetypeBuilder<
  AutoMovieArchetypeInstrument.Affordance,
  AutoMovieArchetypeInstrument.Dimension
>;

/*
 * The drawn dimensions.
 */
type Drawn = Partial<Record<AutoMovieArchetypeInstrument.Dimension, number>>;
