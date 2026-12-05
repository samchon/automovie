import type { IEquineHarnessEstimates } from "./IEquineHarnessEstimates";

/*
 * A single horse's driving harness, laid on the horse's body: a breast collar
 * with its neck strap, a driving saddle with its tugs, terrets and girth, a
 * backstrap and crupper, hip straps and a breeching, and a bridle with blinkers
 * and a bit.
 *
 * Every strap lies on the body where the fitting guides read put it. The breast
 * collar runs from just behind one elbow round the front of the chest to the
 * other at the point of shoulder's height (IVC Carriage's measuring chart;
 * Harness Stuff: at the point of shoulder, not rubbing it); its ends are the
 * points of draft, where the traces pull. The driving saddle sits where a
 * riding saddle would, its tugs at the barrel's sides on the trunk's axis,
 * where a cart's shafts are held (Harness Stuff: the tugs stay at the saddle's
 * centre in draft), and its terrets on top carry the driving lines back to the
 * driver. The backstrap runs from behind the saddle along the back to the tail,
 * the hip straps down from the croup to the breeching, and the breeching round
 * the hindquarters `breechingDrop` below the point of buttock (Hammill). The
 * bridle's cheekpieces run from the poll to the bit rings at the mouth, a
 * blinker on each.
 */
/**
 * The construction sizes no source read gives, metres, each an estimate:
 * `strap`, a strap's radius; `pad`, the driving saddle's width, thickness and
 * length; `terret`, a terret's distance either side of the spine and its rise
 * above the pad; `ring`, a buckle's or ring's radius; `blinker`, a blinker's
 * height and length and its place along the cheekpiece from the poll, as a
 * share, since the model has no eye to centre it on (Harness Stuff: the
 * blinker's middle level with the eye's middle); `arc`, how many straight
 * segments draw a curved strap.
 */
export const EQUINE_HARNESS_ESTIMATES: Readonly<IEquineHarnessEstimates> = {
  strap: 0.012,
  pad: { width: 0.24, thickness: 0.04, length: 0.3 },
  terret: { x: 0.08, rise: 0.06 },
  ring: 0.02,
  blinker: { height: 0.08, length: 0.1, along: 0.3 },
  arc: 6,
};
