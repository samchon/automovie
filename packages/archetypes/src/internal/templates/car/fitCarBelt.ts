import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import type { E } from "./E";
import type { ICarBuild } from "./ICarBuild";
import type { ICarScene } from "./ICarScene";
import type { Pt } from "./Pt";
import { SEATBELT_TONGUE_REF } from "./SEATBELT_TONGUE_REF";
import { addBodySite } from "./addBodySite";
import { addFixedLeaf } from "./addFixedLeaf";
import { addMovingFrame } from "./addMovingFrame";
import { barBetween } from "./barBetween";
import { diff } from "./diff";
import { facingFrame } from "./facingFrame";
import { half } from "./half";
import { identityFrame } from "./identityFrame";
import { leafOf } from "./leafOf";
import { neg } from "./neg";
import { prod } from "./prod";
import { sharedMatter } from "./sharedMatter";
import { sum } from "./sum";

export function fitCarBelt(
  scene: ICarScene,
  held: ICarBuild["belt"],
  paint: Readonly<Record<"trim" | "metal" | "buckleButtons", string>>,
  seat: {
    readonly name: string;
    readonly side: 1 | -1;
    readonly floor: Pt;
    readonly stalk: Pt;
    readonly buckle: Pt;
  },
): void {
  const { reel, lower, guide, buckle, button, fit } = held;
  const name = `${seat.name}Seatbelt`;
  const [x, y, z] = seat.floor;
  const [bx, by, bz] = seat.buckle;
  const inward = seat.side === 1 ? "-x" : "+x";
  const trim = sharedMatter("abs", paint.trim);
  const metal = sharedMatter("steel", paint.metal);
  const guideY = sum(y, held.guideHeight);
  const lowerZ = sum(z, half(sum(reel[2], lower[2])));

  addFixedLeaf(scene, "body", `${name}Reel`, identityFrame([x, sum(y, half(reel[1])), z]), leafOf({ type: "box", width: reel[0], height: reel[1], depth: reel[2] }, trim), `body-${name}Reel`);
  addFixedLeaf(scene, "body", `${name}Lower`, identityFrame([x, sum(y, half(lower[1])), lowerZ]), leafOf({ type: "box", width: lower[0], height: lower[1], depth: lower[2] }, metal), `body-${name}Lower`);
  addFixedLeaf(scene, "body", `${name}Guide`, identityFrame([x, guideY, z]), leafOf({ type: "box", width: guide[0], height: guide[1], depth: guide[2] }, trim), `body-${name}Guide`);

  addBodySite(scene, `${name}LowerAnchor`, AutoMovieArchetypeContact.point({ frame: facingFrame([x, sum(y, lower[1]), lowerZ], inward, "+y") }));
  addBodySite(scene, `${name}Anchor`, AutoMovieArchetypeContact.point({ frame: facingFrame([diff(x, prod(seat.side, 0.5, guide[0])), guideY, z], inward, "+y") }));
  addBodySite(scene, `${name}Tongue`, AutoMovieArchetypeContact.point({ frame: facingFrame([x, diff(guideY, held.rest), z], inward, "+y") }));

  const slot = (center: number, width: E, depth: E) => [
    { x: diff(center, half(width)), y: neg(half(depth)) },
    { x: sum(center, half(width)), y: neg(half(depth)) },
    { x: sum(center, half(width)), y: half(depth) },
    { x: diff(center, half(width)), y: half(depth) },
  ];
  const top = sum(by, buckle.height);
  addFixedLeaf(scene, "body", `${name}Stalk`, identityFrame(), barBetween(seat.stalk, seat.buckle, held.stalk, metal), `body-${name}Stalk`);
  addFixedLeaf(
    scene,
    "body",
    `${name}Housing`,
    facingFrame([bx, sum(by, half(buckle.height)), bz], "-z"),
    leafOf(
      {
        type: "extrusion",
        outer: slot(0, buckle.width, buckle.depth),
        holes: [
          slot(0, sum(SEATBELT_TONGUE_REF.thickness, prod(2, fit)), sum(SEATBELT_TONGUE_REF.bladeWidth, prod(2, fit))),
          slot(button.x, sum(button.width, prod(2, fit)), sum(button.depth, prod(2, fit))),
        ],
        depth: buckle.height,
      },
      trim,
    ),
    `body-${name}Housing`,
  );
  addBodySite(scene, `${name}Buckle`, AutoMovieArchetypeContact.point({ frame: facingFrame([bx, top, bz], "+y") }));

  const release = `${name}Release`;
  const pressPt: Pt = [sum(bx, button.x), sum(top, button.press), bz];
  addMovingFrame(scene, "body", release, "slide", facingFrame(pressPt, "-y"), [0, button.press]);
  addFixedLeaf(
    scene,
    release,
    `${release}Button`,
    identityFrame([0, half(button.height), 0]),
    leafOf(
      { type: "box", width: button.width, height: button.height, depth: button.depth },
      sharedMatter("abs", paint.buckleButtons),
      {
        sites: {
          [release]: AutoMovieArchetypeContact.pad({ frame: facingFrame([0, neg(half(button.height)), 0], "-y"), width: button.width, depth: button.depth }),
        },
      },
    ),
    `${release}-button`,
  );
  scene.sites[release] = AutoMovieArchetypePart.ref(`${release}Button`, release);
}
