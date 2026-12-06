import type { ICannonPiecesEstimates } from "./ICannonPiecesEstimates";

/*
 * The naval gun, the mortar and the swivel gun, built on their read figures: a
 * 32-pounder of 56 cwt on a four-truck carriage, a mortar on its bed at its
 * fixed 45 degrees, and a swivel gun on its yoke. Every size the sources do not
 * give is a named estimate in `ESTIMATES`; the searches are recorded in
 * records-cannon.md.
 *
 * Each stands on level ground or deck, its muzzle toward `+Z`. `muzzle` is the
 * muzzle's face and `vent` the vent's orifice, sockets, `+Y` out; a naval gun's
 * tube turns on `elevation`, a hinge on its trunnions' axis, and its trucks
 * stand under the carriage's cheeks; a mortar's tube is fixed on its bed at 45
 * degrees.
 */
/**
 * The sizes no source read gives, each an estimate:
 *
 * - `tube`: a tube's outside radius over its bore's, a ratio.
 * - `trunnion`: the trunnions behind the tube's middle, a share of its length.
 * - `carriage`: a naval carriage's length, width and height of its cheeks,
 *   metres, and its trucks' spacing along it as a share of its length.
 * - `elevation`, `depression`: a naval gun's quoin range, degrees.
 * - `vent`: the vent ahead of the breech's end, a share of the tube's length.
 * - `mortar`: a mortar's trunnions above its bed's top, a share of the bed's
 *   width.
 * - `bed`: a mortar bed's height, a share of its width.
 * - `swivel`: a swivel gun's pin above its socket, the yoke's arms' height and
 *   their spread, metres, its tilt either way, degrees, and the tiller's
 *   length, metres; the National Park Service's demonstration manual draws a
 *   Y-shaped swivel and a wooden tiller without sizes (secondary).
 *
 * Searched: the 1861 Ordnance Manual, Griffiths 1856, Douglas 1860, the 1852
 * and 1866 US Navy ordnance instructions (records-cannon.md).
 */
export const CANNON_PIECES_ESTIMATES: Readonly<ICannonPiecesEstimates> = {
  tube: 2,
  trunnion: 0.1,
  carriage: { length: 1.8, width: 0.9, height: 0.6, trucks: 0.7 },
  elevation: 10,
  depression: 5,
  vent: 0.05,
  mortar: 0.4,
  bed: 0.4,
  swivel: { pin: 0.15, arm: 0.12, spread: 0.12, tilt: 30, tiller: 0.4 },
};
