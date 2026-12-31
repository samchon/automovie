import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import type { E } from "./E";
import type { ICarBuild } from "./ICarBuild";
import type { ICarScene } from "./ICarScene";
import { addFixedLeaf } from "./addFixedLeaf";
import { addMovingFrame } from "./addMovingFrame";
import { diff } from "./diff";
import { facingFrame } from "./facingFrame";
import { half } from "./half";
import { identityFrame } from "./identityFrame";
import { leafOf } from "./leafOf";
import { neg } from "./neg";
import { prod } from "./prod";
import { sharedMatter } from "./sharedMatter";
import { sum } from "./sum";

export function fitCarConsole(
  scene: ICarScene,
  build: ICarBuild,
  paint: Readonly<Record<"trim" | "metal", string>>,
  sizes: {
    readonly gearSwing: E;
    readonly parkingSwing: E;
    readonly buttonPress: E;
    readonly brakeLength: E;
    readonly brakeRise: E;
    readonly brakeRun: E;
  },
  brake: "lever" | "button",
  floorY: E,
  seatZ: E,
): void {
  const { console: stand, gear, parking } = build;
  const trim = sharedMatter("abs", paint.trim);
  const metal = sharedMatter("steel", paint.metal);
  const topY = sum(floorY, stand.height);
  const consoleZ = sum(seatZ, stand.ahead);
  addFixedLeaf(
    scene,
    "body",
    "console",
    identityFrame([0, diff(topY, half(stand.height)), consoleZ]),
    leafOf({ type: "box", width: stand.width, height: stand.height, depth: stand.length }, trim),
    "body-console",
  );

  const gearZ = sum(consoleZ, gear.ahead);
  addMovingFrame(scene, "body", "gearSelector", "hinge", facingFrame([0, topY, gearZ], "+x", "+y"), [neg(sizes.gearSwing), sizes.gearSwing]);
  addFixedLeaf(
    scene,
    "gearSelector",
    "gearLever",
    identityFrame([0, half(gear.height), 0]),
    leafOf({ type: "tube", stations: [{ y: 0, outer: gear.radius, inner: 0 }, { y: gear.height, outer: gear.radius, inner: 0 }] }, metal),
    "gearSelector-lever",
  );
  addFixedLeaf(
    scene,
    "gearSelector",
    "gearKnob",
    identityFrame([0, sum(gear.height, half(gear.knobLength)), 0]),
    leafOf(
      { type: "tube", stations: [{ y: 0, outer: gear.knob, inner: 0 }, { y: gear.knobLength, outer: gear.knob, inner: 0 }] },
      trim,
      {
        sites: {
          gearKnob: AutoMovieArchetypeContact.round({ frame: facingFrame([0, half(gear.knobLength), 0], "+y"), radius: gear.knob }),
        },
      },
    ),
    "gearSelector-knob",
  );
  scene.sites.gearKnob = AutoMovieArchetypePart.ref("gearKnob", "gearKnob");

  const pivotX = parking.beside;
  const pivotZ = diff(consoleZ, parking.behind);
  if (brake === "button") {
    const [width, height, depth] = parking.button;
    const faceY = sum(topY, sum(sizes.buttonPress, height));
    addMovingFrame(scene, "body", "parkingBrakeButton", "slide", facingFrame([pivotX, faceY, pivotZ], "-y"), [0, sizes.buttonPress]);
    addFixedLeaf(
      scene,
      "parkingBrakeButton",
      "parkingBrakeButtonCap",
      identityFrame([0, half(height), 0]),
      leafOf(
        { type: "box", width, height, depth },
        metal,
        {
          sites: {
            parkingBrakeButtonFace: AutoMovieArchetypeContact.pad({ frame: facingFrame([0, neg(half(height)), 0], "-y"), width, depth }),
          },
        },
      ),
      "parkingBrakeButton-cap",
    );
    scene.sites.parkingBrakeButtonFace = AutoMovieArchetypePart.ref("parkingBrakeButtonCap", "parkingBrakeButtonFace");
    return;
  }

  const brakeFrame = AutoMovieArchetypeLocalFrame.facing([pivotX, topY, pivotZ], [0, sizes.brakeRise, sizes.brakeRun], [1, 0, 0]);
  addMovingFrame(scene, "body", "parkingBrake", "hinge", brakeFrame, [0, sizes.parkingSwing]);
  const shaft = prod(parking.sleeveStart, sizes.brakeLength);
  const sleeve = prod(diff(1, parking.sleeveStart), sizes.brakeLength);
  addFixedLeaf(
    scene,
    "parkingBrake",
    "parkingBrakeLever",
    identityFrame([0, half(shaft), 0]),
    leafOf({ type: "tube", stations: [{ y: 0, outer: parking.radius, inner: 0 }, { y: shaft, outer: parking.radius, inner: 0 }] }, metal),
    "parkingBrake-lever",
  );
  addFixedLeaf(
    scene,
    "parkingBrake",
    "parkingBrakeSleeve",
    identityFrame([0, sum(shaft, half(sleeve)), 0]),
    leafOf(
      { type: "tube", stations: [{ y: 0, outer: parking.sleeve, inner: 0 }, { y: sleeve, outer: parking.sleeve, inner: 0 }] },
      sharedMatter("rubber", paint.trim),
      {
        sites: {
          parkingBrakeGrip: AutoMovieArchetypeContact.grip({
            frame: facingFrame([0, 0, 0], "-z", "+y"),
            length: parking.grip,
            radius: parking.sleeve,
          }),
        },
      },
    ),
    "parkingBrake-sleeve",
  );
  scene.sites.parkingBrakeGrip = AutoMovieArchetypePart.ref("parkingBrakeSleeve", "parkingBrakeGrip");
}
