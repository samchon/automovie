import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDensity } from "../../../core/AutoMovieArchetypeDensity";
import { AutoMovieArchetypeDrawSession } from "../../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeRefusal } from "../../../core/AutoMovieArchetypeRefusal";
import { AutoMovieArchetypeDeck } from "../../../vehicles/AutoMovieArchetypeDeck";

/**
 * A stretch of a ship's flush weather deck between its two sides, with a
 * guardrail along each side: a steel tube toprail and round-bar lower rails on
 * flat-bar stanchions.
 */
export function createDeckArchetype(
  params: AutoMovieArchetypeDeck.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeDeck.Affordance,
  AutoMovieArchetypeDeck.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeDeck.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeDeck.Dimension>(
      "deck",
      AutoMovieArchetypeDeck.UNITS,
      seed,
      params,
    );
  const d: Record<
    Exclude<AutoMovieArchetypeDeck.Dimension, "mass">,
    number
  > = draw.dimensions(AutoMovieArchetypeDeck.BANDS);
  const { length, beam }: AutoMovieArchetypeDeck.IParams = params;
  if (length <= 0)
    throw new AutoMovieArchetypeRefusal({
      kind: "parameter",
      archetype: "deck",
      axis: "length",
      value: length,
      feasible: { kind: "range", minimum: 0, maximum: null, unit: "m" },
      reason: `a deck of ${length} m has no length`,
      fix: "give the stretch of deck's length in metres",
    });
  if (beam <= 2 * d.breadth)
    throw new AutoMovieArchetypeRefusal({
      kind: "parameter",
      archetype: "deck",
      axis: "beam",
      value: beam,
      feasible: {
        kind: "range",
        minimum: 2 * d.breadth,
        maximum: null,
        unit: "m",
      },
      reason: `a deck ${beam} m wide leaves no room between its two stanchions of ${d.breadth} m`,
      fix: `give the ship's beam, more than ${2 * d.breadth} m`,
    });

  // The stanchions: the fewest bays that keep each inside the spacing, evenly from end to end.
  const bays: number = Math.ceil(length / d.spacing);
  const bay: number = length / bays;
  // The lower rails: the fewest that keep every opening inside its bound, the lowest at its greatest opening, the others evenly up to the toprail's underside.
  const rise: number = d.height - d.toprail - d.lowest;
  const rails: number = Math.ceil(rise / (d.rail + d.opening));
  const pitch: number = rise / rails;

  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeDeck.Affordance,
    AutoMovieArchetypeDeck.Dimension
  > = new AutoMovieArchetypeBuilder({
    material: "steel",
    id: params.id,
    name: "deck",
    draw,
  });
  builder.box(
    "plate",
    AutoMovieEngineVector3.create(beam, ESTIMATES.plate, length),
    AutoMovieEngineVector3.create(0, -ESTIMATES.plate / 2, 0),
    { color: DECK, surface: "steel" },
  );
  const inside: number = beam / 2 - d.breadth / 2;
  const post: number = d.height - d.toprail / 2;
  for (const [side, sign] of [
    ["left", 1],
    ["right", -1],
  ] as const) {
    const x: number = sign * inside;
    for (let k: number = 0; k <= bays; k++)
      builder.box(
        `stanchion-${side}-${k}`,
        AutoMovieEngineVector3.create(d.breadth, post, d.thickness),
        AutoMovieEngineVector3.create(x, post / 2, -length / 2 + k * bay),
        { color: RAIL, surface: "steel" },
      );
    builder.rod(
      `toprail-${side}`,
      d.toprail / 2,
      AutoMovieEngineVector3.create(x, post, -length / 2),
      AutoMovieEngineVector3.create(x, post, length / 2),
      { color: RAIL, surface: "steel" },
    );
    for (let k: number = 0; k < rails; k++) {
      const y: number = d.lowest + d.rail / 2 + k * pitch;
      builder.rod(
        `rail-${side}-${k + 1}`,
        d.rail / 2,
        AutoMovieEngineVector3.create(x, y, -length / 2),
        AutoMovieEngineVector3.create(x, y, length / 2),
        { color: RAIL, surface: "steel" },
      );
    }
    builder.affordance({
      id: `${side}Rail`,
      kind: "bar",
      symmetry: "round",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(x, post, 0),
        AutoMovieEngineVector3.create(0, 1, 0),
        AutoMovieEngineVector3.create(0, 0, 1),
      ),
      extent: null,
      grip: "power",
      aperture: d.toprail,
      length,
    });
  }
  builder.affordance({
    id: "deck",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, 0, 0),
    ),
    extent: null,
    width: beam - 2 * d.breadth,
    depth: length,
  });

  // The mass: steel's density times the plate's, the stanchions', the lower rails' and the toprails' volumes.
  const tube: number =
    Math.PI * ((d.toprail / 2) ** 2 - (d.toprail / 2 - d.wall) ** 2);
  const volume: number =
    beam * ESTIMATES.plate * length +
    2 *
      ((bays + 1) * d.breadth * d.thickness * post +
        (rails * Math.PI * (d.rail / 2) ** 2 + tube) * length);
  return builder.build(
    draw.derive("mass", AutoMovieArchetypeDensity.STEEL * volume),
  );
}

/*
 * The construction sizes no source read gives, metres, each an estimate no act
 * reads and no band declares: `plate`, the deck plating's thickness under the
 * walking surface. Searched for #3497's deck without a figure: the Liberty ship
 * EC2-S-C1's deck plating and scantlings; the 1984 ASME landmark brochure, the
 * NPS and MARAD pages and the Liberty ship design pages give the hull's
 * dimensions only. The source to read is the ship's midship section drawing.
 */
const ESTIMATES: Readonly<IEstimates> = { plate: 0.02 };

/*
 * Deck paint.
 */
const DECK: string = "#7a6f62";

/*
 * Guardrail paint.
 */
const RAIL: string = "#d9d4c7";

interface IEstimates {
  plate: number;
}
