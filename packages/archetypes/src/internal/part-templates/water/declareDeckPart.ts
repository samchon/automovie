import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeDeck as Deck } from "../../../models/vehicles/water/AutoMovieArchetypeDeck";
import type { IPartContact } from "../mechanism/IPartContact";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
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

type Size = Deck.DrawnDimension | "beam" | "plate";

/**
 * Declare a stretch of steel deck whose walking surface is the plane `Y = 0`, with a guardrail
 * along each side.
 *
 * A guardrail to ISO 5480 has its sizes checked against the limits of that standard.
 */
export function declareDeckPart(params: Deck.IPartParams = {}): IAutoMoviePartAssembly {
  const {
    guard = "iso5480",
    length = Deck.REFERENCE.length,
    beam = Deck.REFERENCE.beam,
    plate = Deck.REFERENCE.plate,
    drawings,
    ...stated
  } = params;
  const rail: Record<Deck.DrawnDimension, number> = { ...Deck.GUARD };
  for (const name of Object.keys(rail) as Deck.DrawnDimension[]) rail[name] = stated[name] ?? rail[name];
  if (guard === "specimen") return laidDeck(length, rail, { ...rail, beam, plate }, drawings);
  const sizes: Readonly<Record<Size, PartMeasure>> = { ...rail, beam, plate };
  const fixed: Record<string, number> = {};
  const bindings: Record<string, IAutoMovieModelDeclaration.IExpression<string>> = {};
  for (const [name, size] of Object.entries(sizes))
    if (typeof size === "number") fixed[name] = size;
    else bindings[name] = size;
  const names = Object.keys(sizes) as Size[];
  return passedOn(
    laidDeck(
      length,
      rail,
      Object.fromEntries(names.map((name) => [name, { dimension: name }])) as unknown as Readonly<
        Record<Size, PartMeasure>
      >,
      drawings,
    ),
    {
      draw: {
        family: "deck",
        units: Object.fromEntries(names.map((name) => [name, Deck.UNITS[name]])),
        fixed,
        limits: Deck.RULES,
      },
      bindings,
    },
  );
}

/**
 * The deck with as many stanchions and rails as its guardrail needs.
 *
 * @param guard The sizes of the guardrail by which they are counted.
 * @param size All sizes, each a number or a named dimension.
 */
function laidDeck(
  length: number,
  guard: Readonly<Record<Deck.DrawnDimension, number>>,
  size: Readonly<Record<Size, PartMeasure>>,
  drawings: Deck.IPartParams["drawings"],
): IAutoMoviePartAssembly {
  const { beam, plate, height, toprail, rail, lowest, breadth, thickness } = size;
  const bays: number = Math.ceil(length / guard.spacing);
  const rows: number = Math.ceil(
    (guard.height - guard.toprail - guard.lowest) / (guard.rail + guard.opening),
  );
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
    const x: PartMeasure = times(0.5 * sign, minus(beam, breadth));
    const posts: Record<string, PartPoint> = {};
    for (let bay = 0; bay <= bays; bay++)
      posts[`${bay}`] = [x, times(0.5, top), times(bay / bays - 0.5, minus(length, thickness))];
    const rails: Record<string, PartPoint> = {};
    for (let row = 0; row < rows; row++)
      rails[`${row}`] = [x, plus(lowest, times(0.5, rail), times(row / rows, rise)), -0.5 * length];
    solids[`${side}Stanchion`] = boxSolid("steel", [breadth, top, thickness], [0, 0, 0], {
      copies: posts,
    });
    solids[`${side}Toprail`] = tubeSolid(
      "steel",
      [times(0.5, toprail), minus(times(0.5, toprail), size.wall)],
      length,
      [x, top, -0.5 * length],
      { turn: ahead },
    );
    solids[`${side}Rail`] = tubeSolid("steel", [times(0.5, rail), 0], length, [0, 0, 0], {
      turn: ahead,
      copies: rails,
    });
    sites[`${side}Rail`] = gripContact(length, times(0.5, toprail), [x, top, 0], facing("+y", "+z"));
  }
  return declareMechanismPart({
    members: { body: { solids, sites } },
    pairs: [["leftRail", "rightRail"]],
    drawings,
  });
}
