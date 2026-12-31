import type { IAutoMovieModelOutputFill } from "@automovie/interface";

import type { IObjectPart } from "./IObjectPart";

/**
 * What lies in a vessel, drawn up to a level that stays as the vessel tilts.
 *
 * The room is all that the contents fill when it is full. The channel `filling` adds a share of
 * it, so at minus the share at rest the vessel is empty. Whoever carries the vessel bears the
 * contents by their `density` or their `mass` at rest, and the vessel keeps its own mass.
 *
 * @param room The closed room and its place.
 * @param fill The `share` of the room that is full at rest and the weight in it, by `density`,
 *   kilograms per cubic metre, or `mass`, kilograms; without weight when both are absent.
 *   `repose` is the greatest slope at which its surface lies still, degrees; it stays level when
 *   absent.
 * @param look Its color and roughness.
 */
export function heldContents(
  room: Pick<IObjectPart.IPiece, "shape" | "at" | "turn" | "on">,
  fill: Omit<IAutoMovieModelOutputFill, "type" | "part" | "share"> & {
    readonly share: IObjectPart.Measure;
  },
  look: Pick<IObjectPart.IPiece, "color" | "roughness">,
): {
  readonly pieces: { readonly contents: IObjectPart.IPiece };
  readonly outputs: NonNullable<IObjectPart["outputs"]>;
  readonly channels: NonNullable<NonNullable<IObjectPart["rig"]>["channels"]>;
} {
  return {
    pieces: { contents: { ...room, ...look, matter: "food", drawn: true } },
    outputs: [
      { channel: "filling", factor: 1, to: { type: "fill", part: "contents", ...fill } },
    ],
    channels: [{ id: "filling", unit: "share", range: { least: -1, most: 1 }, rest: 0 }],
  };
}
