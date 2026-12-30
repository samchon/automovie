import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeSpinningRod } from "../../models/props/tool/AutoMovieArchetypeSpinningRod";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { SPINNING_ROD_BUILD } from "../handheld-accessories/SPINNING_ROD_BUILD";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { fitHandle } from "../object-parts/fitHandle";
import { ownSizes } from "../object-parts/ownSizes";
import { product } from "../object-parts/product";
import { rodBetween } from "../object-parts/rodBetween";
import { rodPiece } from "../object-parts/rodPiece";
import { turnedPiece } from "../object-parts/turnedPiece";

type Measure = IObjectPart.Measure;

/** Rings the line runs through where the author states none, the last at the tip. */
const GUIDES: number = 6;

/** A spinning rod on its butt with its reel toward `-Z`, the crank on the reel's `-X` side. */
export function declareSpinningRodPart(
  params: AutoMovieArchetypeSpinningRod.IPartParams,
  reference: typeof AutoMovieArchetypeSpinningRod.REFERENCE,
): IAutoMoviePartAssembly {
  const { length, mass, gripDiameter, crank } = reference;
  const { size, kg } = ownSizes({ ...SPINNING_ROD_BUILD, length, mass, gripDiameter, crank }, params, [
    params.guides,
    params.handle,
  ]);
  const spool: Measure = scaled<string>(0.5, size.spool);
  const { gripLength, reelDrop, reelHeight, spoolLength } = size;
  const blank: Measure = scaled<string>(0.5, size.blankDiameter);
  const rod: Measure = scaled<string>(0.5, size.reelRod);
  const wire: Measure = scaled<string>(0.5, size.rotorWire);
  const middle: Measure = sum<string>(gripLength, size.reelRise);
  const back: Measure = scaled<string>(-1, reelDrop);
  const base: Measure = sum<string>(middle, scaled<string>(0.5, reelHeight));
  const top: Measure = sum<string>(base, spoolLength);
  const aluminium = { matter: "aluminium" } as const;
  const spooled: IObjectPart.Point = [0, sum<string>(base, scaled<string>(0.5, spoolLength)), back];
  const upper = strung(params, size, top, [0, top, sum<string>(back, spool)]);
  const handling = crankOf(size, middle, back, rod);
  const held: IObjectPart.Point = [0, scaled<string>(0.5, gripLength), 0];
  const radius: Measure = scaled<string>(0.5, size.gripDiameter);
  const cork = { matter: "wood", kgPerM3: MATERIAL_DENSITIES.cork } as const;
  const handle = fitHandle(
    params.handle,
    { at: [0, gripLength, 0], turn: OBJECT_TURNS.Y_TO_NEG_Y },
    {
      pieces: { handle: rodPiece(radius, gripLength, { ...cork, at: held }) },
      sites: { grip: bodyGrip(held, "y-z", gripLength, radius, { matter: "wood" }) },
    },
  );
  const stem: Measure = difference<string>(
    difference<string>(reelDrop, scaled<string>(0.5, size.reelDepth)),
    blank,
  );
  return declareObjectPart({
    groups: upper,
    kg,
    pieces: {
      reel: boxPiece([size.reelWidth, reelHeight, size.reelDepth], {
        ...aluminium,
        at: [0, middle, back],
        bevel: scaled<string>(0.15, size.reelWidth),
      }),
      stem: rodPiece(rod, stem, {
        ...aluminium,
        at: [0, middle, scaled<string>(-1, sum<string>(blank, scaled<string>(0.5, stem)))],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
      }),
      spool: rodPiece(spool, spoolLength, { ...aluminium, at: spooled }),
      rotor: rodPiece(wire, spoolLength, {
        matter: "steel",
        on: "rotor",
        at: [sum<string>(wire, spool), spooled[1], back],
      }),
      ...handling.pieces,
      ...handle.pieces,
    },
    components: handle.components,
    moves: {
      ...handling.moves,
      rotor: { type: "hinge", range: "endless", at: spooled, drive: "follower" },
    },
    sites: { ...handling.sites, ...handle.sites },
    rig: {
      couplings: [
        {
          type: "sum",
          id: "rotorGear",
          terms: [
            { coordinate: { of: "rotor" }, factor: 1 },
            // One turn of the crank lays the retrieved line round the spool.
            {
              coordinate: { of: "crank" },
              factor: quotient<string>(
                scaled<string>(-1, params.retrieve ?? reference.retrieve),
                scaled<string>(Math.PI, size.spool),
              ),
            },
          ],
          range: { least: 0, most: 0 },
        },
      ],
    },
  });
}

type Sizes = Readonly<
  Record<
    AutoMovieArchetypeSpinningRod.BuildDimension | "length" | "crank",
    Measure
  >
>;

/** The axle, the arm and the knob that the other hand turns, at rest straight down. */
function crankOf(
  { crank, handleReach, knobLength, knobDiameter }: Sizes,
  y: Measure,
  z: Measure,
  rod: Measure,
): Required<Pick<IObjectPart, "pieces" | "moves" | "sites">> {
  const side: Measure = difference<string>(knobLength, handleReach);
  const low: Measure = difference<string>(y, crank);
  const grip: IObjectPart.Point = [difference<string>(side, scaled<string>(0.5, knobLength)), low, z];
  const knob: Measure = scaled<string>(0.5, knobDiameter);
  return {
    pieces: {
      axle: rodPiece(rod, scaled<string>(-1, side), {
        matter: "steel",
        at: [scaled<string>(0.5, side), y, z],
        turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
      }),
      arm: rodPiece(rod, crank, {
        matter: "steel",
        on: "crank",
        at: [side, difference<string>(y, scaled<string>(0.5, crank)), z],
      }),
      knob: rodPiece(knob, knobLength, {
        matter: "plastic",
        on: "crank",
        at: grip,
        turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
      }),
    },
    moves: {
      crank: {
        type: "hinge",
        range: "endless",
        at: [side, y, z],
        turn: OBJECT_TURNS.Y_TO_NEG_X,
      },
    },
    sites: {
      crankGrip: bodyGrip(grip, "x-z", knobLength, knob, { matter: "plastic", on: "crank" }),
    },
  };
}

/** The blank with its guides and the line that runs from the spool through them to the tip. */
function strung(
  params: AutoMovieArchetypeSpinningRod.IPartParams,
  size: Sizes,
  top: Measure,
  leaves: IObjectPart.Point,
): readonly IObjectPart.IGroup[] {
  const { length, gripLength, blankDiameter, tipDiameter, guide, guideWire, line } = size;
  const count = {
    name: "guides", value: params.guides ?? GUIDES, least: 1,
    reason: "The line passes through a guide at the tip.",
  };
  const guides = { dimension: "{guide.count}" };
  const blank: Measure = scaled<string>(0.5, blankDiameter);
  const tip: Measure = scaled<string>(0.5, tipDiameter);
  const under: Measure = sum<string>(blank, sum<string>(scaled<string>(0.5, guide), guideWire));
  const spacing: Measure = scaled<string>(quotient<string>(1, guides), difference<string>(length, top));
  const free: Measure = difference<string>(length, gripLength);
  const height = (index: Measure) => difference<string>(
    difference<string>(length, scaled<string>(0.5, guideWire)),
    scaled<string>(difference<string>(guides, sum<string>(1, index)), spacing),
  );
  const radiusAt = (y: Measure): Measure =>
    difference<string>(
      blank,
      product<string>(
        difference<string>(blank, tip),
        quotient<string>(difference<string>(y, gripLength), free),
      ),
    );
  const index = { dimension: "{guide}" };
  const previous = { dimension: "{guide.previous}" };
  const y = height(index);
  const prior = height(previous);
  const at: IObjectPart.Point = [0, y, scaled<string>(-1, under)];
  const wire = scaled<string>(0.5, guideWire);
  const bore = scaled<string>(0.5, guide);
  const outer = sum<string>(bore, guideWire);
  const thread = scaled<string>(0.5, line);
  const on = params.bow === undefined ? undefined : "bow{guide.previous}";
  const fittings = (from: IObjectPart.Point, carrier?: string): IObjectPart.IGroupBody => ({
    pieces: {
      "guide{guide}": turnedPiece([
        { y: scaled<string>(-1, wire), radius: outer, bore },
        { y: wire, radius: outer, bore },
      ], { matter: "steel", at, on: carrier }),
      "foot{guide}": rodPiece(wire, blank, {
        matter: "steel", on: carrier,
        at: [0, y, scaled<string>(-0.5, blank)],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
      }),
      "line{guide}": rodBetween(thread, from, at, { matter: "plastic", on: carrier }),
    },
  });
  const link = (low: Measure, high: Measure, carrier?: string) => turnedPiece([
    { y: low, radius: radiusAt(low) },
    { y: high, radius: radiusAt(high) },
  ], { on: carrier, matter: "plastic", kgPerM3: MATERIAL_DENSITIES.epoxyGlassFibre });
  const end = (carrier?: string): IObjectPart.ISite => ({
    on: carrier, at: [0, length, 0], surface: { type: "point" }, matter: "plastic",
  });
  // The first link stays in the grip. Each intermediate guide carries the next hinge.
  const hinge = (most: Measure): IObjectPart.IMove => ({
    type: "hinge", at: [0, y, 0], turn: OBJECT_TURNS.Y_TO_NEG_X, range: [0, most],
  });
  return [
    {
      index: "guide", count,
      atFirst: fittings(leaves),
      afterFirst: fittings([0, prior, scaled<string>(-1, under)], on),
    },
    {
      index: "guide", count, extra: -1,
      empty: { pieces: { bowLink0: link(gripLength, length) }, sites: { tip: end() } },
      atFirst: {
        pieces: { bowLink0: link(gripLength, y) },
        ...(params.bow === undefined ? {} : {
          moves: { bow0: { ...hinge(params.bow), control: "bow" } },
        }),
      },
      afterFirst: {
        pieces: { "bowLink{guide}": link(prior, y, on) },
        ...(params.bow === undefined ? {} : {
          moves: { "bow{guide}": { ...hinge(params.bow), drive: "follower", on } },
          rig: {
            couplings: [{
              type: "sum", id: "bow{guide}Follows",
              terms: [
                { coordinate: { of: "bow{guide}" }, factor: 1 },
                { coordinate: { of: "bow0" }, factor: -1 },
              ],
              range: { least: 0, most: 0 },
            }],
          },
        }),
      },
      atLast: {
        pieces: { "bowLink{guide.next}": link(y, length, params.bow === undefined ? undefined : "bow{guide}") },
        sites: { tip: end(params.bow === undefined ? undefined : "bow{guide}") },
      },
    },
  ];
}
