import { AutoMovieCoreGarmentSeams } from "@automovie/core";
import type {
  IAutoMovieArchetypeError,
  IAutoMovieGarmentDart,
  IAutoMovieGarmentEdge,
  IAutoMovieGarmentPanel,
  IAutoMovieGarmentPattern,
  IAutoMovieGarmentSeam,
  IAutoMovieGarmentSpan,
  IAutoMovieGarmentTopology,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieVector2,
} from "@automovie/interface";

import { AutoMovieArchetypePattern } from "../../garment/AutoMovieArchetypePattern";
import type { AutoMovieArchetypeSkirt as Skirt } from "../../garment/AutoMovieArchetypeSkirt";
import { meshSkirt } from "./meshSkirt";
import { skirtError } from "./skirtError";

/** Walk the front from wearer right to left along +X and the back in reverse. */
export function draftSkirt(input: Skirt.IDraft): Skirt.Result<Skirt.ICut> {
  const { length, hipDrop, density, flare, spacing } = input;
  const errors: IAutoMovieArchetypeError[] = [];
  function positive(path: string, value: number): boolean {
    if (Number.isFinite(value) && value > 0) return true;
    errors.push(skirtError(path, value, "a finite positive measure"));
    return false;
  }
  const validLength: boolean = positive("length", length);
  const validHip: boolean = positive("hipDrop", hipDrop);
  if (validLength && validHip && hipDrop >= length)
    errors.push(skirtError("hipDrop", hipDrop, "a hip notch above the hem"));
  const validFlare: boolean = positive("flare", flare);
  const allowances = input.allowances ?? { seam: 0, hem: 0, waist: 0 };
  if (
    ![allowances.seam, allowances.hem, allowances.waist].every((v) => v >= 0 && Number.isFinite(v))
  )
    errors.push(skirtError("allowances", allowances, "finite nonnegative cut offsets"));
  positive("density", density);
  positive("spacing", spacing);
  const quarters: Skirt.IQuarter[] = [];
  for (
    const name of
    ["frontLeft", "backLeft", "backRight", "frontRight"] as const
  ) {
    const quarter: Skirt.IQuarter = input[name];
    quarters.push(quarter);
    const { waist, hip, centre, depth } = quarter;
    const validWaist: boolean = positive(name + ".waist", waist);
    const validWidth: boolean = positive(name + ".hip", hip);
    const validCentre: boolean = positive(name + ".centre", centre);
    if (positive(name + ".depth", depth) && validHip && depth >= hipDrop)
      errors.push(skirtError(name + ".depth", depth, "an apex above the hip notch"));
    if (validFlare && validWaist && validWidth) {
      const intake: number = hip - flare - waist;
      if (!(intake > 0))
        errors.push(skirtError(name + ".hip", hip, "positive dart intake after side shaping"));
      else if (
        validCentre &&
        !(centre > intake / 2 &&
        centre < waist + intake / 2)
      )
        errors.push(skirtError(name + ".centre", centre, "both dart legs inside the quarter"));
    }
  }
  if (errors.length) return { success: false, errors, value: null };

  const notch: number = hipDrop / length;
  const run: number = flare / notch;
  function panel(id: string, positiveX: Skirt.IQuarter, negativeX: Skirt.IQuarter,
    plus: string, minus: string): IAutoMovieGarmentPanel {
    const right: number = positiveX.hip - flare;
    const left: number = negativeX.hip - flare;
    const a: IAutoMovieVector2 = { x: right, y: 0 };
    const b: IAutoMovieVector2 = { x: -left, y: 0 };
    const c: IAutoMovieVector2 = { x: -left - run, y: -length };
    const d: IAutoMovieVector2 = { x: right + run, y: -length };
    function dart(q: Skirt.IQuarter, sign: number): IAutoMovieGarmentDart {
      const half: number = (q.hip - flare - q.waist) / 2;
      const x: number = sign * q.centre;
      return {
        edge: "waist",
        from: (right - x - half) / (left + right),
        to: (right - x + half) / (left + right),
        apex: { x, y: -q.depth },
      };
    }
    function side(
      name: string,
      points: IAutoMovieVector2[],
      at: number,
    ): IAutoMovieGarmentEdge {
      return {
        id: name,
        points,
        allowance: allowances.seam,
        notches: [{ id: name + "-hip", at }],
      };
    }
    return {
      id,
      grain: { x: 0, y: -1 },
      edges: [
        {
          id: "waist",
          opening: "waist",
          points: [a, b],
          allowance: allowances.waist,
        },
        side(minus, [b, c], notch),
        { id: "hem", opening: "hem", points: [c, d], allowance: allowances.hem },
        side(plus, [d, a], 1 - notch),
      ],
      darts: [dart(positiveX, 1), dart(negativeX, -1)],
    };
  }
  const pattern: IAutoMovieGarmentPattern = {
    panels: [
      panel("front", input.frontLeft, input.frontRight, "left", "right"),
      panel("back", input.backRight, input.backLeft, "right", "left"),
    ],
  };
  const validation: IAutoMovieResult<AutoMovieArchetypePattern.ILayout, IAutoMovieGeometryError, null> =
    AutoMovieArchetypePattern.validate(pattern);
  if (!validation.success)
    return { success: false, value: null, errors: validation.errors };
  function seam(edge: string, split: number): IAutoMovieGarmentSeam {
    function span(
      panel: string,
      from: number,
      to: number,
    ): IAutoMovieGarmentSpan {
      return { panel, edge, from, to };
    }
    return {
      id: edge,
      a: [span("front", 0, split), span("front", split, 1)],
      b: [span("back", 1, 0)],
    };
  }
  const seams: IAutoMovieGarmentSeam[] = [
    seam("left", 1 - notch),
    seam("right", notch),
  ];
  const joined: IAutoMovieResult<IAutoMovieGarmentTopology, IAutoMovieGeometryError, null> =
    AutoMovieCoreGarmentSeams.compile(pattern, seams, density);
  if (!joined.success) return joined;
  return meshSkirt(input, quarters, pattern, seams, joined.value);
}
