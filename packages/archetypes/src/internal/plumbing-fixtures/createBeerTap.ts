import { AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeBeerTap } from "../../architecture/AutoMovieArchetypeBeerTap";
import { BEER_TAP_BANDS } from "./BEER_TAP_BANDS";
import { BEER_TAP_UNITS } from "./BEER_TAP_UNITS";

/**
 * A two-faucet beer tower on a bar counter: a column on a round base under a
 * tee head, a standard faucet out of each side of the head's front.
 *
 * The counter is the `XZ` plane, the tower's base centred on the origin, the
 * faucets facing the bartender at `+Z`, spaced along `X`. Each faucet's shank
 * leaves the head's front face at the head's middle height; its spout hangs the
 * maker's drop under the shank and its lever stud rises over the spout.
 * `leftSpout` and `rightSpout` are the spouts' tips, sockets facing down, under
 * which a glass is held; `leftTap` and `rightTap` are the lever studs' tops,
 * where a tap handle screws on and a hand pulls it. The tap handle itself is
 * not built, and the levers state no travel: no source read gives a handle's
 * length or throw.
 * Parameter params: Any dimension the author fixes.
 * Parameter seed: The seed that draws every dimension left free inside its band;
 * absent, each takes the middle of its band.
 * Returns: The tower.
 * For a fixed dimension outside its band.
 */
export function createBeerTap(
  params: AutoMovieArchetypeBeerTap.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeBeerTap.Affordance,
  AutoMovieArchetypeBeerTap.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeBeerTap.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeBeerTap.Dimension>(
      "beerTap",
      BEER_TAP_UNITS,
      seed,
      params,
    );
  const d: Record<AutoMovieArchetypeBeerTap.Dimension, number> =
    draw.dimensions(BEER_TAP_BANDS);
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeBeerTap.Affordance,
    AutoMovieArchetypeBeerTap.Dimension
  > = new AutoMovieArchetypeBuilder({
    material: "composite",
    acoustic: "metal",
    id: params.id,
    name: "beer tower",
    draw,
  });
  const chrome: string = "#c9ccd1";
  const middle: number = TOWER.height - TOWER.head / 2;
  const half: number = (TOWER.spacing + TOWER.head) / 2;
  builder.rod(
    "base",
    TOWER.base / 2,
    AutoMovieEngineVector3.create(0, 0, 0),
    AutoMovieEngineVector3.create(0, ESTIMATES.plate, 0),
    {
      color: chrome,
    },
  );
  builder.rod(
    "column",
    TOWER.column / 2,
    AutoMovieEngineVector3.create(0, ESTIMATES.plate, 0),
    AutoMovieEngineVector3.create(0, middle, 0),
    {
      color: chrome,
    },
  );
  builder.rod(
    "head",
    TOWER.head / 2,
    AutoMovieEngineVector3.create(-half, middle, 0),
    AutoMovieEngineVector3.create(half, middle, 0),
    {
      color: chrome,
    },
  );
  const face: number = TOWER.head / 2;
  for (const [side, sign] of [
    ["left", 1],
    ["right", -1],
  ] as const) {
    const x: number = (sign * TOWER.spacing) / 2;
    const spout: number = face + FAUCET.spout;
    const tip: number = middle - FAUCET.drop;
    const top: number = tip + FAUCET.stud;
    builder.rod(
      `${side}-body`,
      ESTIMATES.body / 2,
      AutoMovieEngineVector3.create(x, middle, face),
      AutoMovieEngineVector3.create(x, middle, face + FAUCET.length),
      { color: chrome },
    );
    builder.rod(
      `${side}-spout`,
      ESTIMATES.body / 2,
      AutoMovieEngineVector3.create(x, tip, spout),
      AutoMovieEngineVector3.create(x, middle, spout),
      {
        color: chrome,
      },
    );
    builder.rod(
      `${side}-stud`,
      ESTIMATES.stud / 2,
      AutoMovieEngineVector3.create(x, middle, spout),
      AutoMovieEngineVector3.create(x, top, spout),
      {
        color: chrome,
      },
    );
    builder.affordance({
      id: side === "left" ? "leftSpout" : "rightSpout",
      kind: "socket",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(x, tip, spout),
        AutoMovieEngineVector3.create(0, -1, 0),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      extent: null,
    });
    builder.affordance({
      id: side === "left" ? "leftTap" : "rightTap",
      kind: "handle",
      symmetry: "round",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(x, top, spout),
        AutoMovieEngineVector3.create(0, 0, 1),
        AutoMovieEngineVector3.create(0, 1, 0),
      ),
      extent: null,
      grip: "power",
    });
  }
  return builder.build(d.mass);
}

/**
 * The tower's sizes, metres, from Perlick's air-cooled tee tower EA2110 sheet:
 * `height`, the counter to the top of the head, 12 15/16 in; `column`, 4 5/8 in
 * across; `base`, 6 in across; `head`, the tee head's depth, 6 7/16 in; and
 * `spacing`, the faucets' centres 5-1/2 in apart on a two-faucet tower
 * (https://api.perlick.com/Data/PDFFiles//EA2110-6Bfba2768c662b1c0d5b52433686318804b7918c83_Z2459_Air_Cooled_Tee_Towers_Spec_Rev_07_12_24.pdf).
 */
const TOWER: Readonly<ITower> = {
  height: (12 + 15 / 16) * AutoMovieArchetypeUnits.INCH,
  column: (4 + 5 / 8) * AutoMovieArchetypeUnits.INCH,
  base: 6 * AutoMovieArchetypeUnits.INCH,
  head: (6 + 7 / 16) * AutoMovieArchetypeUnits.INCH,
  spacing: 5.5 * AutoMovieArchetypeUnits.INCH,
};

/**
 * A faucet's sizes, metres, from Micro Matic's 4933 standard faucet drawing:
 * `length`, 62.67 mm from the shank's face; `spout`, the spout 44.03 mm out
 * from the shank's face; `drop`, the spout's tip 42.15 mm under the shank's
 * centre; and `stud`, the lever stud's top 97.64 mm over the spout's tip
 * (https://res.katom.com/products/711/711-4933BR/711-4933BR.pdf).
 */
const FAUCET: Readonly<IFaucet> = {
  length: 62.67 * AutoMovieArchetypeUnits.MILLIMETRE,
  spout: 44.03 * AutoMovieArchetypeUnits.MILLIMETRE,
  drop: 42.15 * AutoMovieArchetypeUnits.MILLIMETRE,
  stud: 97.64 * AutoMovieArchetypeUnits.MILLIMETRE,
};

/**
 * The construction sizes no source read gives, metres, each an estimate no act
 * reads and no band declares: `plate`, the base plate's thickness; `body`, a
 * faucet body's diameter; `stud`, the lever stud's diameter.
 */
const ESTIMATES: Readonly<IEstimates> = {
  plate: 0.01,
  body: 0.025,
  stud: 0.01,
};

interface ITower {
  height: number;
  column: number;
  base: number;
  head: number;
  spacing: number;
}

interface IFaucet {
  length: number;
  spout: number;
  drop: number;
  stud: number;
}

interface IEstimates {
  plate: number;
  body: number;
  stud: number;
}
