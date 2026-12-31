import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeDeck } from "../../../models/vehicles/water/AutoMovieArchetypeDeck";
import { product } from "../mechanism/product";
import type { IPartContact } from "../mechanism/IPartContact";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { quotient } from "../../authored-measures/quotient";
import { boxSolid } from "../mechanism/boxSolid";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { facing } from "../mechanism/facing";
import { gripContact } from "../mechanism/gripContact";
import { minus } from "../mechanism/minus";
import { padContact } from "../mechanism/padContact";
import { passedOn } from "../mechanism/passedOn";
import { plus } from "../mechanism/plus";
import { times } from "../mechanism/times";
import { tubeSolid } from "../mechanism/tubeSolid";

type Size = AutoMovieArchetypeDeck.DrawnDimension | "beam" | "plate";

/**
 * Declare a stretch of steel deck whose walking surface is the plane `Y = 0`, with a guardrail
 * along each side.
 *
 * A guardrail to ISO 5480 has its sizes checked against the limits of that standard.
 */
export function declareDeckPart(params: AutoMovieArchetypeDeck.IPartParams = {}): IAutoMoviePartAssembly {
  const {
    guard = "iso5480",
    length = AutoMovieArchetypeDeck.REFERENCE.length,
    beam = AutoMovieArchetypeDeck.REFERENCE.beam,
    plate = AutoMovieArchetypeDeck.REFERENCE.plate,
    drawings,
    ...stated
  } = params;
  const rail: Record<AutoMovieArchetypeDeck.DrawnDimension, number> = { ...AutoMovieArchetypeDeck.GUARD };
  for (const name of Object.keys(rail) as AutoMovieArchetypeDeck.DrawnDimension[]) rail[name] = stated[name] ?? rail[name];
  if (guard === "specimen") return laidDeck(length, { ...rail, beam, plate }, drawings);
  const sizes: Readonly<Record<Size, PartMeasure>> = { ...rail, beam, plate };
  const names = Object.keys(sizes) as Size[];
  return passedOn(
    laidDeck(
      length,
      Object.fromEntries(names.map((name) => [name, { dimension: name }])) as unknown as Readonly<
        Record<Size, PartMeasure>
      >,
      drawings,
    ),
    {
      draw: {
        family: "deck",
        units: Object.fromEntries(names.map((name) => [name, AutoMovieArchetypeDeck.UNITS[name]])),
        limits: AutoMovieArchetypeDeck.RULES,
      },
      bindings: sizes,
    },
  );
}

/**
 * The deck with as many stanchions and rails as its guardrail needs.
 *
 * @param size All sizes, each a number or a named dimension.
 */
function laidDeck(
  length: number,
  size: Readonly<Record<Size, PartMeasure>>,
  drawings: AutoMovieArchetypeDeck.IPartParams["drawings"],
): IAutoMoviePartAssembly {
  const { beam, plate, height, toprail, rail, lowest, breadth, thickness } = size;
  // Count bays over the whole deck before insetting the end posts by half their thickness.
  const posts: PartMeasure = minus(1, { function: "floor", of: quotient(times(-1, length), size.spacing) });
  const top: PartMeasure = minus(height, times(0.5, toprail));
  const rise: PartMeasure = minus(height, toprail, lowest);
  const ahead = facing("+z");
  const solids: Record<string, IPartSolid> = {
    plate: boxSolid("steel", [beam, plate, length], [0, times(-0.5, plate), 0]),
  };
  const sites: Record<string, IPartContact> = {
    top: padContact([minus(beam, times(2, breadth)), length], [0, 0, 0], facing("+y")),
  };
  for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
    const x: PartMeasure = product(times(0.5, sign), minus(beam, breadth));
    solids[`${side}Stanchion`] = {
      ...boxSolid("steel", [breadth, top, thickness], [x, times(0.5, top), 0]),
      course: {
        shape: { type: "line", along: "z", align: "center", length: minus(length, thickness) },
        count: posts,
      },
    };
    solids[`${side}Toprail`] = tubeSolid(
      "steel",
      [times(0.5, toprail), minus(times(0.5, toprail), size.wall)],
      length,
      [x, top, times(-0.5, length)],
      { turn: ahead },
    );
    // The tube points aft, so its local +Z points up the posts.
    solids[`${side}Rail`] = {
      ...tubeSolid("steel", [times(0.5, rail), 0], length,
        [x, plus(lowest, times(0.5, rail)), times(0.5, length)], { turn: facing("-z") }),
      course: {
        shape: { type: "line", along: "z", align: "min", length: rise, space: "start" },
        spacing: { most: plus(rail, size.opening) },
      },
    };
    sites[`${side}Rail`] = gripContact(length, times(0.5, toprail), [x, top, 0], facing("+y", "+z"));
  }
  return declareMechanismPart({
    members: { body: { solids, sites } },
    pairs: [["leftRail", "rightRail"]],
    drawings,
  });
}
