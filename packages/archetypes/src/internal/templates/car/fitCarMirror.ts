import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import type { ICarBuild } from "./ICarBuild";
import type { ICarScene } from "./ICarScene";
import type { Pt } from "./Pt";
import { addFixedLeaf } from "./addFixedLeaf";
import { diff } from "./diff";
import { facingFrame } from "./facingFrame";
import { half } from "./half";
import { identityFrame } from "./identityFrame";
import { leafOf } from "./leafOf";
import { neg } from "./neg";
import { sharedMatter } from "./sharedMatter";

export function fitCarMirror(
  scene: ICarScene,
  onFrame: string,
  prefix: string,
  siteName: string,
  mirror: ICarBuild["mirror"] | ICarBuild["doorMirror"],
  center: Pt,
  housingColor: string,
  glassColor: string,
): void {
  const { housing, width, height, glass } = mirror;
  addFixedLeaf(
    scene,
    onFrame,
    `${prefix}Housing`,
    identityFrame(center),
    leafOf({ type: "box", width: housing[0], height: housing[1], depth: housing[2] }, sharedMatter("abs", housingColor)),
  );
  addFixedLeaf(
    scene,
    onFrame,
    `${prefix}Glass`,
    identityFrame([center[0], center[1], diff(center[2], half(housing[2]))]),
    leafOf(
      { type: "box", width, height, depth: glass },
      sharedMatter("glass", glassColor),
      {
        sites: {
          [siteName]: AutoMovieArchetypeContact.pad({ frame: facingFrame([0, 0, neg(half(glass))], "-z", "-x"), width, depth: height }),
        },
      },
    ),
  );
  scene.sites[siteName] = AutoMovieArchetypePart.ref(`${prefix}Glass`, siteName);
}
