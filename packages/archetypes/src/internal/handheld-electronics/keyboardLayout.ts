import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDesktopKeyboard } from "../../models/props/instrument/AutoMovieArchetypeDesktopKeyboard";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IKeyField } from "./IKeyField";

/** Dimensions of a deck and its caps. The front of the key field lies behind the palm rest and margin. */
export function keyboardLayout<D extends string>(
  size: Readonly<Record<"depth" | "height" | "margin", IAutoMovieModelDeclaration.IExpression<D>>>,
  build: AutoMovieArchetypeDesktopKeyboard.IBuild,
  field: IKeyField,
  palmRest: IAutoMovieModelDeclaration.IExpression<D>,
) {
  const span = (pitches: IKeyField.Pitches) => scaled<never>(pitches, build.pitch);
  const floor = scaled<D>(build.floor, size.height);
  const top = difference<D>(size.height, scaled<D>(build.proud, size.height));
  const stroke = scaled<D>(build.press, size.height);
  const middle = difference<D>(
    scaled<D>(0.5, size.depth),
    sum<D>(sum<D>(size.margin, palmRest), scaled<never>(0.5, span(field.depth))),
  );
  const rowAt = (row: IKeyField.Pitches) => sum<D>(middle, span(row));
  const [a, semicolon] = ["a", ";"].map((site) => field.keys.find((key) => key.site === site));
  return {
    middle,
    stroke,
    floor,
    boardHeight: difference<D>(top, floor),
    boardCentre: scaled<D>(0.5, sum<D>(top, floor)),
    cap: difference<D>(difference<D>(size.height, floor), scaled<D>(build.room, stroke)),
    width: span(field.width),
    depth: span(field.depth),
    openings: field.rows.map(({ x, row, width, depth }) => ({
      x: span(x),
      y: rowAt(row),
      width: span(width),
      height: span(depth),
    })),
    keys: field.keys.map((key) => ({
      name: key.name,
      site: key.site,
      x: span(key.x),
      z: span(key.row),
      width: span(difference<never>(key.width, build.gap)),
      depth: span(difference<never>(key.depth, build.gap)),
      faceWidth: span(key.character ? 1 : key.width),
      faceDepth: span(key.character ? 1 : key.depth),
    })),
    home: a === undefined || semicolon === undefined ? undefined : {
      x: span(scaled<never>(0.5, sum<never>(a.x, semicolon.x))),
      z: rowAt(a.row),
      width: span(sum<never>(difference<never>(semicolon.x, a.x), 1)),
    },
  };
}
