import type { IObjectPart } from "./IObjectPart";

/**
 * The same pieces in one color.
 *
 * @param pieces The pieces by their names.
 * @param color The color as `#rrggbb`. Absent, every piece keeps its own.
 */
export function painted<Name extends string>(
  pieces: Readonly<Record<Name, IObjectPart.IPiece>>,
  color: string | undefined,
): Record<Name, IObjectPart.IPiece> {
  const names = Object.keys(pieces) as Name[];
  return Object.fromEntries(
    names.map((name) => [
      name,
      color === undefined ? pieces[name] : { ...pieces[name], color },
    ]),
  ) as Record<Name, IObjectPart.IPiece>;
}
