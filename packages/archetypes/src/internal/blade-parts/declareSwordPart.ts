import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeSword } from "../../models/weapons/AutoMovieArchetypeSword";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { SWORD_MODELS } from "../blade-geometry/SWORD_MODELS";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { CREATE_SWORD_SHAPES_SHAPES } from "../stage-prop-geometry/CREATE_SWORD_SHAPES_SHAPES";
import { swordBlade } from "./swordBlade";
import { swordFigures } from "./swordFigures";
import { swordHilt } from "./swordHilt";

/** A blade up `+Y` from its shoulder at the origin, its hilt below and its true edge toward `+Z`. */
export function declareSwordPart(
  params: AutoMovieArchetypeSword.IPartParams,
  reference: typeof AutoMovieArchetypeSword.REFERENCE,
): IAutoMoviePartAssembly {
  const kind: AutoMovieArchetypeSword.Kind = params.kind ?? "armingSword";
  const shape: AutoMovieArchetypeSword.IShape = {
    ...CREATE_SWORD_SHAPES_SHAPES[kind],
    ...params.build,
  };
  const { size, kg } = ownSizes(swordFigures(kind, params.model, reference), params, [
    params.build,
    params.blade,
    params.hilt,
  ]);
  const hilt = params.hilt === undefined ? swordHilt(kind, shape, size.hiltLength) : undefined;
  const blade = params.blade === undefined
    ? swordBlade(shape, { length: size.bladeLength, width: size.bladeWidth }, params.bladeKg)
    : undefined;
  const assembly = declareObjectPart({
    kg,
    fixed: blade?.fixed,
    pieces: { ...hilt?.pieces, ...blade?.pieces },
    components: {
      ...(params.hilt === undefined ? {} : {
        handle: {
          part: params.hilt,
          turn: OBJECT_TURNS.Y_TO_NEG_Y,
          sites: { grip: "grip", ...(shape.reverse && { reverseGrip: "reverseGrip" }) },
        },
      }),
      ...(params.blade === undefined ? {} : {
        blade: {
          part: params.blade,
          sites: {
            tip: "tip", edge: "edge", flat: "flat",
            ...(shape.double && { falseEdge: "falseEdge" }),
          },
        },
      }),
    },
    sites: hilt?.sites,
  });
  if (!blade && !hilt) return assembly;
  const fuller = blade ? shape.fuller : null;
  const models: typeof AutoMovieArchetypeSword.MODELS = SWORD_MODELS;
  const options = Object.fromEntries(Object.keys(models[kind] ?? {}).map((id) => [id, {}]));
  const base = assembly.uses[assembly.base]!;
  return {
    ...assembly,
    uses: {
      ...assembly.uses,
      [assembly.base]: {
        ...base,
        bindings: {
          ...(blade && { bladeLength: size.bladeLength, bladeWidth: size.bladeWidth }),
          ...(hilt && { hiltLength: size.hiltLength }),
        },
        draw: {
          family: "sword",
          ...(params.model === undefined ? {} : { choices: { model: { value: params.model, options } } }),
          units: {
            ...(blade && { bladeLength: "m", bladeWidth: "m", curve: "m" } as const),
            ...(hilt && { hiltLength: "m" } as const),
            ...(fuller && { fullerPlace: "", fullerWidth: "", fullerDepth: "", full: "", ends: "" } as const),
          },
          fixed: {
            ...(blade && { curve: shape.curve }),
            ...(fuller && {
              fullerPlace: fuller.place, fullerWidth: fuller.width, fullerDepth: fuller.depth,
              full: fuller.full, ends: fuller.ends,
            }),
          },
          limits: {
            ...(blade && {
              curve: { unit: "m", minimum: 0, maximum: null,
                source: "The point lies back from the shoulder or directly above it." },
              bladeLength: { unit: "m", minimum: "curve", maximum: null, open: "minimum",
                source: "The chord must reach above the shoulder." },
              bladeWidth: { unit: "m", minimum: 0, maximum: null, open: "minimum",
                source: "The shoulder has a positive width." },
            } as const),
            ...(hilt && {
              hiltLength: {
                unit: "m",
                minimum: sum<never>(shape.guardHeight, shape.cap ?? scaled<never>(2, shape.pommel)),
                maximum: null, open: "minimum",
                source: "A grip fits between the guard and pommel.",
              },
            } as const),
            ...(fuller && {
              fullerDepth: { unit: "", minimum: 0, maximum: 1, open: "maximum",
                source: "The fullers of both flats leave a web between them." },
              fullerWidth: { unit: "", minimum: 0, maximum: 1, open: "minimum",
                source: "A fuller has a positive width." },
              full: { unit: "", minimum: 0, maximum: 1, source: "The hollow starts at the shoulder." },
              ends: { unit: "", minimum: "full", maximum: 1, open: "minimum",
                source: "The fuller runs out behind the place up to which it keeps its depth." },
            } as const),
          },
          constraints: fuller === null ? [] : [
            { terms: { fullerPlace: 1, fullerWidth: 0.5 }, maximum: 0.5,
              reason: "The fuller lies inside the true edge." },
            { terms: { fullerPlace: 1, fullerWidth: -0.5 }, minimum: -0.5,
              reason: "The fuller lies inside the back." },
          ],
        },
      },
    },
  };
}
