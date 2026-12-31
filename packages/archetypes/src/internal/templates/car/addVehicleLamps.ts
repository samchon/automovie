import type { IAutoMovieColor } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeCoupling } from "../../../primitives/physics/AutoMovieArchetypeCoupling";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import type { E } from "./E";
import type { ICarBuild } from "./ICarBuild";
import type { ICarLenses } from "./ICarLenses";
import type { ICarScene } from "./ICarScene";
import type { Matter } from "./Matter";
import { addFixedLeaf } from "./addFixedLeaf";
import { diff } from "./diff";
import { facingFrame } from "./facingFrame";
import { half } from "./half";
import { identityFrame } from "./identityFrame";
import { leafOf } from "./leafOf";
import { mkPort } from "./mkPort";
import { prod } from "./prod";
import { sum } from "./sum";

const WARM_BEAM: ICarLenses.Rgb = { r: 1, g: 0.95, b: 0.85 };

const LAMP_CHANNELS = ["headlamps", "tailLamps", "brakeLamps", "indicatorLeft", "indicatorRight"] as const;

export function addVehicleLamps(
  scene: ICarScene,
  spec: ICarBuild["lamps"],
  halfW: E,
  frontZ: E,
  rearZ: E,
  bonnetY: E,
  beltY: E,
  bumperTop: E,
): void {
  const { margin, proud, head: headLamp, front: frontInd, rear: rearLamp, beam, lenses } = spec;
  const glow: IAutoMovieColor = { ...(beam.color ?? WARM_BEAM), a: null, hex: null };
  const finishOf = (unlit: ICarLenses.Rgb, lit: ICarLenses.Rgb): Matter => ({
    ...AutoMovieArchetypeMatter.shared("abs"),
    baseColor: { ...unlit, a: null, hex: null },
    roughness: lenses.roughness,
    emissive: { ...lit, a: null, hex: null },
  });
  const headMatter = finishOf(lenses.head, beam.color ?? WARM_BEAM);
  const tailMatter = finishOf(lenses.tail.unlit, lenses.tail.lit);
  const indMatter = finishOf(lenses.indicator.unlit, lenses.indicator.lit);

  const lampRoom = diff(bonnetY, bumperTop);
  const noseY = sum(bumperTop, half(lampRoom));
  const headH = prod(headLamp.height, lampRoom);
  const frontLensZ = sum(frontZ, half(proud));
  const frontBeamZ = sum(frontZ, proud);
  const rearLensZ = diff(rearZ, half(proud));
  const rearTailY = diff(beltY, sum(rearLamp.below, half(rearLamp.height)));
  const rearIndY = diff(beltY, sum(rearLamp.below, rearLamp.height, half(rearLamp.indicator)));
  const headX = (sign: 1 | -1): E => prod(sign, diff(halfW, sum(margin, frontInd, half(headLamp.width))));
  const frontIndX = (sign: 1 | -1): E => prod(sign, diff(halfW, sum(margin, half(frontInd))));
  const rearLampX = (sign: 1 | -1): E => prod(sign, diff(halfW, sum(margin, half(rearLamp.width))));

  for (const id of LAMP_CHANNELS) {
    scene.channels.push(AutoMovieArchetypeCoupling.channel({
      id,
      unit: "share",
      range: { least: 0, most: 1 },
      rest: 0,
    }));
  }

  for (const [side, sign] of [["Left", 1], ["Right", -1]] as const) {
    const headName = `headlamp${side}`;
    const frontIndName = `frontIndicator${side}`;
    const tailName = `tailLamp${side}`;
    const rearIndName = `rearIndicator${side}`;
    addFixedLeaf(scene, "body", headName, identityFrame([headX(sign), noseY, frontLensZ]), leafOf({ type: "box", width: headLamp.width, height: headH, depth: proud }, headMatter), `body-${headName}`);
    addFixedLeaf(scene, "body", frontIndName, identityFrame([frontIndX(sign), noseY, frontLensZ]), leafOf({ type: "box", width: frontInd, height: headH, depth: proud }, indMatter), `body-${frontIndName}`);
    addFixedLeaf(scene, "body", tailName, identityFrame([rearLampX(sign), rearTailY, rearLensZ]), leafOf({ type: "box", width: rearLamp.width, height: rearLamp.height, depth: proud }, tailMatter), `body-${tailName}`);
    addFixedLeaf(scene, "body", rearIndName, identityFrame([rearLampX(sign), rearIndY, rearLensZ]), leafOf({ type: "box", width: rearLamp.width, height: rearLamp.indicator, depth: proud }, indMatter), `body-${rearIndName}`);

    const lightPort = `lamp_${headName}`;
    scene.framePorts.body![lightPort] = mkPort(facingFrame([headX(sign), noseY, frontBeamZ], "+z", "+x"), "support");
    scene.lights[headName] = {
      type: "spot",
      at: AutoMovieArchetypePart.ref("body", lightPort),
      color: glow,
      intensity: beam.intensity,
      range: beam.range,
      coneAngle: beam.cone,
      innerConeAngle: beam.full,
    };
    scene.outputs.push(
      { channel: "headlamps", to: { type: "look", part: headName, property: "emission" }, factor: 1, rest: 0 },
      { channel: "headlamps", to: { type: "light", light: headName, property: "emission" }, factor: 1, rest: 0 },
      { channel: "tailLamps", to: { type: "look", part: tailName, property: "emission" }, factor: lenses.share.tail, rest: 0 },
      { channel: "brakeLamps", to: { type: "look", part: tailName, property: "emission" }, factor: lenses.share.brake, rest: 0 },
      { channel: side === "Left" ? "indicatorLeft" : "indicatorRight", to: { type: "look", part: frontIndName, property: "emission" }, factor: 1, rest: 0 },
      { channel: side === "Left" ? "indicatorLeft" : "indicatorRight", to: { type: "look", part: rearIndName, property: "emission" }, factor: 1, rest: 0 },
    );
  }
}
