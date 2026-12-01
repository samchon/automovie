import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeBoat } from "../AutoMovieArchetypeBoat";
import { BOAT_MODELS } from "../constants/BOAT_MODELS";
import { BoatHull } from "./BoatHull";
import { BoatOars } from "./BoatOars";
import { BoatRecipe } from "./BoatRecipe";

/*
 * Assemble a boat with its fixed, positive-Z bow.
 *
 * The hull model and material determine the bottom and the gunwale around the
 * waterline. The outfitting callback owns the contacts beyond the hull.
 * Parameter kind: The fixed hull form.
 * Parameter outfit: Adds the form's seats and other interior equipment.
 * Parameter params: The hull's authored options.
 * Parameter seed: Uses the original named draw session to resolve omitted settings.
 * Returns: The digital model and its authored contact frames.
 * For inputs the selected catalogue profile
 * cannot use.
 */
export function BoatConstruction(
  kind: AutoMovieArchetypeBoat.Kind,
  params: Omit<AutoMovieArchetypeBoat.IParams, "kind">,
  seed: number | undefined,
  outfit: BoatConstruction.Outfit,
): AutoMovieArchetype<
  AutoMovieArchetypeBoat.Affordance,
  AutoMovieArchetypeBoat.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeBoat.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeBoat.Dimension>(
      "boat",
      AutoMovieArchetypeBoat.UNITS,
      seed,
      params,
    );
  // One read hull whole and, for a canoe, one of its layups; a rowboat's blades are the oar its span calls for.
  const hull: IBoatConstructionHull = draw.model<AutoMovieArchetypeBoat.Model>(
    "model",
    params.model,
    BOAT_MODELS.hulls[kind],
  );
  const layup: IBoatConstructionLayup =
    draw.model<AutoMovieArchetypeBoat.Layup>(
      "layup",
      params.layup,
      hull.name === undefined ? undefined : BOAT_MODELS.layups[hull.name],
    );
  const drawn: Partial<Record<AutoMovieArchetypeBoat.Dimension, number>> = {
    ...draw.dimensions(BoatRecipe.BANDS[kind], BoatRecipe.BANDS),
    ...hull.figures,
    ...layup.figures,
  };
  // A rowboat's blades follow its beam, by the oar its span calls for: derived, not drawn.
  function derived(
    blade: IBoatConstructionDerivedBlade,
  ): Partial<Record<AutoMovieArchetypeBoat.Dimension, number>> {
    return {
      bladeLength: draw.derive("bladeLength", blade.bladeLength),
      bladeWidth: draw.derive("bladeWidth", blade.bladeWidth),
    };
  }
  const d: Partial<Record<AutoMovieArchetypeBoat.Dimension, number>> =
    kind === "rowboat"
      ? { ...drawn, ...derived(BoatOars.blade(drawn.beam!)) }
      : drawn;
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeBoat.Affordance,
    AutoMovieArchetypeBoat.Dimension
  > = new AutoMovieArchetypeBuilder({
    material: "composite",
    acoustic: "wood",
    id: params.id,
    name: kind === "launch" ? "pulling boat" : kind,
    draw,
  });
  const length: number = d.length!;
  const beam: number = d.beam!;
  const draft: number = d.draft ?? AutoMovieArchetypeBoat.DRAFT[kind];
  const bottom: number = -draft;
  const gunwale: number = d.depth! - draft;
  const stern: number = kind === "canoe" ? 0 : (AutoMovieArchetypeBoat.TRANSOM * beam) / 2;
  const ends: number = kind === "canoe" ? bottom + d.endHeight! : gunwale;

  // The hull: a bottom, and each side in two flat panels, aft from the transom's corner (a canoe's stern post) to the widest beam amidships, and forward to the stem.
  builder.box(
    "bottom",
    AutoMovieEngineVector3.create(
      beam * AutoMovieArchetypeBoat.ESTIMATES.bottom.beam,
      AutoMovieArchetypeBoat.ESTIMATES.bottom.thickness,
      length * AutoMovieArchetypeBoat.ESTIMATES.bottom.length,
    ),
    AutoMovieEngineVector3.create(
      0,
      bottom + AutoMovieArchetypeBoat.ESTIMATES.bottom.thickness / 2,
      0,
    ),
    { color: BoatHull.PAINT, surface: "wood" },
  );
  for (const [side, sign] of [
    ["left", 1],
    ["right", -1],
  ] as const) {
    BoatHull.panel(
      builder,
      `side-${side}-aft`,
      AutoMovieEngineVector3.create(sign * stern, 0, -length / 2),
      AutoMovieEngineVector3.create((sign * beam) / 2, 0, 0),
      bottom,
      gunwale,
    );
    BoatHull.panel(
      builder,
      `side-${side}-fore`,
      AutoMovieEngineVector3.create((sign * beam) / 2, 0, 0),
      AutoMovieEngineVector3.create(0, 0, length / 2),
      bottom,
      gunwale,
    );
  }
  builder.box(
    "stem",
    AutoMovieEngineVector3.create(
      AutoMovieArchetypeBoat.ESTIMATES.post,
      ends - bottom,
      AutoMovieArchetypeBoat.ESTIMATES.post,
    ),
    AutoMovieEngineVector3.create(0, (ends + bottom) / 2, length / 2),
    { color: BoatHull.PAINT },
  );
  if (stern === 0)
    builder.box(
      "sternpost",
      AutoMovieEngineVector3.create(
        AutoMovieArchetypeBoat.ESTIMATES.post,
        ends - bottom,
        AutoMovieArchetypeBoat.ESTIMATES.post,
      ),
      AutoMovieEngineVector3.create(0, (ends + bottom) / 2, -length / 2),
      { color: BoatHull.PAINT },
    );
  if (stern > 0)
    builder.box(
      "transom",
      AutoMovieEngineVector3.create(
        2 * stern,
        gunwale - bottom,
        AutoMovieArchetypeBoat.ESTIMATES.transom,
      ),
      AutoMovieEngineVector3.create(0, (gunwale + bottom) / 2, -length / 2),
      { color: BoatHull.PAINT },
    );

  // The floorboards lie on the bottom board, and people stand on their top.
  const floor: number =
    bottom +
    AutoMovieArchetypeBoat.ESTIMATES.bottom.thickness +
    AutoMovieArchetypeBoat.ESTIMATES.floor.thickness;
  builder.box(
    "floor",
    AutoMovieEngineVector3.create(
      beam * AutoMovieArchetypeBoat.ESTIMATES.floor.beam,
      AutoMovieArchetypeBoat.ESTIMATES.floor.thickness,
      length * AutoMovieArchetypeBoat.ESTIMATES.floor.length,
    ),
    AutoMovieEngineVector3.create(
      0,
      floor - AutoMovieArchetypeBoat.ESTIMATES.floor.thickness / 2,
      0,
    ),
    { color: BoatHull.WOOD, surface: "wood" },
  );
  builder.affordance({
    id: "floor",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, floor, 0),
    ),
    extent: null,
    width: beam * AutoMovieArchetypeBoat.ESTIMATES.floor.beam,
    depth: length * AutoMovieArchetypeBoat.ESTIMATES.floor.length,
  });
  builder.rod(
    "gunwale",
    AutoMovieArchetypeBoat.RAIL / 2,
    AutoMovieEngineVector3.create(beam / 2, gunwale, -length / 8),
    AutoMovieEngineVector3.create(beam / 2, gunwale, length / 8),
    { color: BoatHull.WOOD, surface: "wood" },
  );
  builder.affordance({
    id: "gunwale",
    kind: "bar",
    symmetry: "round",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(beam / 2, gunwale, 0),
      AutoMovieEngineVector3.create(0, 1, 0),
      AutoMovieEngineVector3.create(0, 0, 1),
    ),
    extent: null,
    grip: "power",
    aperture: AutoMovieArchetypeBoat.RAIL,
    length: length / 4,
  });
  builder.affordance({
    id: "bow",
    kind: "ledge",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(
        0,
        ends,
        length / 2 - AutoMovieArchetypeBoat.ESTIMATES.ledge / 2,
      ),
    ),
    extent: null,
    length: AutoMovieArchetypeBoat.ESTIMATES.ledge,
  });
  builder.affordance({
    id: "stern",
    kind: "ledge",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(
        0,
        ends,
        -length / 2 + AutoMovieArchetypeBoat.ESTIMATES.ledge / 2,
      ),
    ),
    extent: null,
    length: Math.max(2 * stern, AutoMovieArchetypeBoat.ESTIMATES.ledge),
  });

  outfit(builder, { d, length, beam, bottom, gunwale, stern });
  return builder.build(d.mass!);
}

/*
 * The hull measurements each fixed-seat boat reads while fitting its supports.
 */
export namespace BoatConstruction {
  /*
   * Measured support frame inputs in the unposed hull's coordinate system.
   */
  export interface IHull {
    /*
     * The resolved base dimensions, including rowboat blade sizes.
     */
    d: Readonly<Partial<Record<AutoMovieArchetypeBoat.Dimension, number>>>;
    /*
     * The bow-to-stern extent.
     */
    length: number;
    /*
     * The widest span across the hull.
     */
    beam: number;
    /*
     * The height of the bottom relative to the waterline.
     */
    bottom: number;
    /*
     * The height of the rail relative to the waterline.
     */
    gunwale: number;
    /*
     * The transom's half-width, zero for a pointed stem.
     */
    stern: number;
  }

  /*
   * Builds the interior and its contacts over the finished hull.
   */
  export type Outfit = (
    builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeBoat.Affordance,
      AutoMovieArchetypeBoat.Dimension
    >,
    hull: IHull,
  ) => void;
}

interface IBoatConstructionHull {
  name: AutoMovieArchetypeBoat.Model | undefined;
  figures: Readonly<Partial<Record<AutoMovieArchetypeBoat.Dimension, number>>>;
}

interface IBoatConstructionLayup {
  figures: Readonly<Partial<Record<AutoMovieArchetypeBoat.Dimension, number>>>;
}

interface IBoatConstructionDerivedBlade {
  bladeLength: number;
  bladeWidth: number;
}
