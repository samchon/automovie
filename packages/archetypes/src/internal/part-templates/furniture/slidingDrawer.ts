import type { IPartMember } from "../mechanism/IPartMember";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { barPull } from "../mechanism/barPull";
import { blockSolid } from "../mechanism/blockSolid";
import { boxSolid } from "../mechanism/boxSolid";
import { caseSolids } from "../mechanism/caseSolids";
import { facing } from "../mechanism/facing";
import { heft } from "../mechanism/heft";
import { minus } from "../mechanism/minus";
import { plus } from "../mechanism/plus";
import { times } from "../mechanism/times";

/**
 * An open box with a front and a bar pull, on a slide of three members at either side.
 *
 * The tracks belong to the case, the runners to the drawer and the members between them to
 * `slide<key>`.
 *
 * @param size The sizes that every drawer of the case shares, metres.
 * @param bay Where this one stands: the middle of its bay, the height it shares, the clear width
 *   of the case and the front of the back and of the case.
 */
export function slidingDrawer(
  size: Readonly<
    Record<
      | "width"
      | "leaf"
      | "wall"
      | "reveal"
      | "boxRoom"
      | "rearGap"
      | "travel"
      | "slideSpace"
      | "slideHeight"
      | "slideMember"
      | "slideLength"
      | "pullLength"
      | "pullDiameter"
      | "pullClearance",
      PartMeasure
    >
  >,
  bay: Readonly<{
    key: string;
    material: IPartSolid["material"];
    middle: PartMeasure;
    pitch: PartMeasure;
    inner: PartMeasure;
    back: PartMeasure;
    mouth: PartMeasure;
  }>,
): Readonly<{
  tracks: Readonly<Record<string, IPartSolid>>;
  members: Readonly<Record<string, IPartMember>>;
}> {
  const { key, material, middle, pitch, inner, back, mouth } = bay;
  const face: PartMeasure = plus(mouth, size.leaf);
  const halfBox: PartMeasure = minus(times(0.5, inner), size.slideSpace);
  const halfHeight: PartMeasure = minus(times(0.5, pitch), size.boxRoom);
  const halfFront: PartMeasure = minus(times(0.5, size.width), size.reveal);
  const halfTall: PartMeasure = minus(times(0.5, pitch), size.reveal);
  /** One member of the slide on both sides, its middle this far from the middle of the case. */
  const rail = (across: PartMeasure): Readonly<Record<string, IPartSolid>> =>
    Object.fromEntries(
      (
        [
          ["Left", 1],
          ["Right", -1],
        ] as const
      ).map(([side, sign]) => [
        side,
        boxSolid(
          "steel",
          [size.slideMember, size.slideHeight, size.slideLength],
          [times(sign, across), middle, minus(mouth, times(0.5, size.slideLength))],
          heft(0.2),
        ),
      ]),
    );
  const word = (name: string, solids: Readonly<Record<string, IPartSolid>>) =>
    Object.fromEntries(Object.entries(solids).map(([side, solid]) => [`${name}${side}`, solid]));
  const bar = barPull(
    "steel",
    [0, middle, face],
    "x",
    { length: size.pullLength, diameter: size.pullDiameter, clearance: size.pullClearance },
    heft(0.05),
  );
  return {
    tracks: word(`track${key}`, rail(minus(times(0.5, inner), times(0.5, size.slideMember)))),
    members: {
      [`drawer${key}`]: {
        joint: {
          type: "slide",
          at: [0, middle, plus(face, plus(size.pullClearance, times(0.5, size.pullDiameter)))],
          turn: facing("+z"),
          range: [0, size.travel],
        },
        solids: {
          ...caseSolids(
            material,
            [times(-1, halfBox), minus(middle, halfHeight), plus(back, size.rearGap)],
            [halfBox, plus(middle, halfHeight), mouth],
            size.wall,
            ["left", "right", "back", "bottom"],
            heft(1),
          ),
          ...word("runner", rail(plus(halfBox, times(0.5, size.slideMember)))),
          front: blockSolid(
            material,
            [times(-1, halfFront), minus(middle, halfTall), mouth],
            [halfFront, plus(middle, halfTall), face],
            heft(2.5),
          ),
          ...bar.solids,
        },
        sites: { [`pull${key}`]: bar.site },
      },
      [`slide${key}`]: {
        joint: {
          type: "slide",
          at: [0, middle, mouth],
          turn: facing("+z"),
          range: [0, times(0.5, size.travel)],
          drive: "follower",
        },
        solids: word("member", rail(minus(times(0.5, inner), times(0.5, size.slideSpace)))),
      },
    },
  };
}
