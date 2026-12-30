import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeViolin } from "../../models/music/AutoMovieArchetypeViolin";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { rodPart } from "../device-parts/rodPart";
import type { InstrumentDimension } from "../instrument-construction/InstrumentDimension";
import { VIOLIN_BUILD } from "./VIOLIN_BUILD";
import { VIOLIN_COLORS } from "./VIOLIN_COLORS";
import { buildBowed } from "./buildBowed";
import { declareStrings } from "./declareStrings";

/**
 * A violin lying on its back, its belly up: the hollow body from its tail at
 * `-X` to the neck's root at the origin, the neck to the nut, and the pegbox
 * and scroll beyond. It has no chinrest.
 *
 * The strings run their length from the nut, so the bridge stands where they
 * end and the body stop is their length less the neck.
 */
export function declareViolin(
  params: AutoMovieArchetypeViolin.IParams,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<AutoMovieArchetypeViolin.Affordance, Dimension> {
  const build = { ...VIOLIN_BUILD, ...params.build };
  const colors = { ...VIOLIN_COLORS, ...params.colors };
  const bodyLength = quantity<Dimension>("bodyLength");
  const rib = quantity<Dimension>("rib");
  const neck = quantity<Dimension>("neck");
  const neckThickness = quantity<Dimension>("neckThickness");
  const neckWidth = quantity<Dimension>("fingerboard");
  const scale = quantity<Dimension>("scale");
  const bridgeHeight = quantity<Dimension>("bridgeHeight");
  const bridgeSpacing = quantity<Dimension>("bridgeSpacing");
  const nutSpacing = quantity<Dimension>("nutSpacing");
  const boardThickness = scaled(build.neck.board, neckWidth);
  /** The ribs with the two plates on them, each its share of the whole. */
  const depth = {
    operator: "/",
    left: rib,
    right: difference<Dimension>(1, scaled<Dimension>(2, build.plate)),
  } as const;
  /** The scroll's own turn is as wide as the neck. */
  const pegboxLength = difference<Dimension>(params.scroll, neckWidth);
  const high = params.handed === "left" ? -1 : 1;
  const body = buildBowed<Dimension>({
    ...build,
    colors,
    bodyLength,
    lowerBout: quantity<Dimension>("lowerBout"),
    waist: quantity<Dimension>("waist"),
    upperBout: quantity<Dimension>("upperBout"),
    depth,
    stop: difference(scale, neck),
    neckLength: neck,
    neckWidth,
    neckDepth: difference(neckThickness, boardThickness),
    boardThickness,
    boardLength: scaled(build.neck.length, scale),
    flare: build.neck.flare,
    bridgeHeight,
    projection: scaled(build.neck.projection, bridgeHeight),
    spacing: scaled<Dimension>({ operator: "/", left: 1, right: 3 }, bridgeSpacing),
    nutSpacing: scaled<Dimension>({ operator: "/", left: 1, right: 3 }, nutSpacing),
    pegboxLength,
    pegs: build.pegs.along.map((beyond) => scaled(beyond, pegboxLength)),
    high,
    // Across is +Z, along +X and out of the belly +Y.
    lay: (x, y, z) => ({
      x: difference(y, bodyLength),
      y: sum(scaled(0.5, depth), z),
      z: x,
    }),
    out: { x: 0, y: 1, z: 0 },
    facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
  });
  const height = (z: typeof body.nutTop) => sum(scaled(0.5, depth), z);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "instrument",
    name: "violin",
    draw,
    parts: [
      ...body.parts,
      rodPart<Dimension>(
        "endButton",
        scaled(build.endButton[0], bridgeSpacing),
        { x: scaled(difference<Dimension>(-1, build.endButton[1]), bodyLength), y: scaled(0.5, depth) },
        { x: scaled(difference<Dimension>(build.endButton[2], 1), bodyLength), y: scaled(0.5, depth) },
        colors.endButton,
        false,
      ),
    ],
    connections: body.connections,
    relations: [
      ...body.relations,
      { type: "above", things: ["scroll", "pegbox"] },
    ],
    fits: [
      ...body.fits,
      { parts: ["body", "endButton"], depth: scaled(build.endButton[0], bridgeSpacing) },
      { parts: ["tailGutEnd", "endButton"], depth: scaled(build.tailGut, body.stringRadius) },
    ],
    joints: body.joints,
    groups: [
      declareStrings<Dimension>(
        4,
        { at: { part: null, offset: { x: neck, y: height(body.nutTop) } }, span: nutSpacing },
        {
          at: { part: null, offset: { x: difference(neck, scale), y: height(body.stringZ) } },
          span: bridgeSpacing,
        },
        params.handed,
      ),
      ...body.places,
    ],
    sites: touching([
      {
        id: "neck",
        symmetry: "half",
        at: {
          part: "neck",
          align: { x: "center", y: "center", z: "center" },
          offset: { z: scaled(0.5, boardThickness) },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        aperture: neckThickness,
        length: neck,
      },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "composite", acoustic: "wood" },
  };
}

type Dimension = InstrumentDimension;
