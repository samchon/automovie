import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordanceCoupling,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeCannon } from "../../weapons/AutoMovieArchetypeCannon";
import { FIELD_GUN_CARRIAGE } from "../firearm-geometry/FIELD_GUN_CARRIAGE";
import { FIELD_GUN_ESTIMATES } from "../firearm-geometry/FIELD_GUN_ESTIMATES";
import { FIELD_GUN_SCREW } from "../firearm-geometry/FIELD_GUN_SCREW";
import { FIELD_GUN_SERVICE } from "../firearm-geometry/FIELD_GUN_SERVICE";
import { FIELD_GUN_TUBE } from "../firearm-geometry/FIELD_GUN_TUBE";
import { FIELD_GUN_VENT } from "../firearm-geometry/FIELD_GUN_VENT";

/**
 * Builds the 6-pdr field gun on the producer's builder: the tube
 * on its trunnions, the cheeks and the stock to the trail's end, the axle and
 * the two wheels, with every part's share of the read weights; then its
 * contacts: the muzzle, the vent and the friction primer in it, the lanyard's
 * toggle 12 ft behind the primer, the trail and its handspike, the limber's
 * seat, the axle and each wheel's top.
 *
 * The tube's 884 lb is shared between its breech and its chase so that the
 * breech bears the read 47 lb preponderance at the rear of the base-ring; the
 * trunnions take their volume's part at the tube's mean density. The carriage's
 * wood and irons share its 540 lb less the axle-tree's read 116 lb by volume,
 * and each wheel carries its read 180 lb by the volumes of its disc, spokes and
 * nave.
 *
 * @param builder The producer's builder.
 * @param recoil The run back on firing, metres: the travel of the `recoil`
 *   slider every part rides.
 */
export function buildFieldGun(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeCannon.Affordance,
    AutoMovieArchetypeCannon.Dimension
  >,
  recoil: number,
): void {
  const bronze: string = "#8c6a3a";
  const wood: string = "#6b5a3e";
  const iron: string = "#3f4246";

  // The places along Z: the trunnions' axis, the muzzle's face, the base-ring's rear and the cascabel's end.
  const radius: number = FIELD_GUN_CARRIAGE.wheel / 2;
  const axis: number = FIELD_GUN_CARRIAGE.trunnionHeight;
  const trunnions: number = -FIELD_GUN_CARRIAGE.trunnionBehind;
  const muzzle: number = trunnions + FIELD_GUN_TUBE.trunnionToFace;
  const base: number = muzzle - FIELD_GUN_TUBE.baseRing;
  const end: number = muzzle - FIELD_GUN_TUBE.whole;

  // The tube's shares: the breech bears the preponderance at the base-ring's rear.
  const breech: number = FIELD_GUN_TUBE.breech / 2;
  const chase: number = FIELD_GUN_TUBE.swell / 2;
  const knob: number = breech * FIELD_GUN_ESTIMATES.cascabel;
  const trunnion: number = FIELD_GUN_TUBE.trunnion / 2;
  const vBreech: number = Math.PI * breech * breech * (trunnions - base);
  const vKnob: number = Math.PI * knob * knob * (base - end);
  const vChase: number = Math.PI * chase * chase * (muzzle - trunnions);
  const vTrunnions: number =
    2 * Math.PI * trunnion * trunnion * FIELD_GUN_TUBE.trunnionLength;
  const density: number =
    FIELD_GUN_TUBE.mass / (vBreech + vKnob + vChase + vTrunnions);
  const tube: number = FIELD_GUN_TUBE.mass - density * vTrunnions;
  const rearArm: number =
    ((vBreech * (trunnions - base)) / 2 +
      vKnob * (trunnions - (base + end) / 2)) /
    (vBreech + vKnob);
  const frontArm: number = (muzzle - trunnions) / 2;
  const rear: number =
    (FIELD_GUN_TUBE.preponderance * (trunnions - base) + tube * frontArm) /
    (rearArm + frontArm);
  const front: number = tube - rear;

  // The carriage's and wheels' shares of the whole.
  const total: number =
    FIELD_GUN_TUBE.mass +
    FIELD_GUN_CARRIAGE.mass +
    2 * FIELD_GUN_CARRIAGE.wheelMass;
  builder.rod(
    "breech",
    breech,
    AutoMovieEngineVector3.create(0, axis, base),
    AutoMovieEngineVector3.create(0, axis, trunnions),
    {
      color: bronze,
      share: (rear * vBreech) / (vBreech + vKnob) / total,
    },
  );
  builder.rod(
    "cascabel",
    knob,
    AutoMovieEngineVector3.create(0, axis, end),
    AutoMovieEngineVector3.create(0, axis, base),
    {
      color: bronze,
      share: (rear * vKnob) / (vBreech + vKnob) / total,
    },
  );
  builder.rod(
    "chase",
    chase,
    AutoMovieEngineVector3.create(0, axis, trunnions),
    AutoMovieEngineVector3.create(0, axis, muzzle),
    {
      color: bronze,
      share: front / total,
    },
  );
  builder.rod(
    "trunnions",
    trunnion,
    AutoMovieEngineVector3.create(
      -(FIELD_GUN_TUBE.rimbases / 2 + FIELD_GUN_TUBE.trunnionLength),
      axis,
      trunnions,
    ),
    AutoMovieEngineVector3.create(
      FIELD_GUN_TUBE.rimbases / 2 + FIELD_GUN_TUBE.trunnionLength,
      axis,
      trunnions,
    ),
    { color: bronze, share: (density * vTrunnions) / total },
  );

  // The carriage: the trail's underside from the top of the axle arm to its ground contact, then on the ground to its end.
  const width: number = FIELD_GUN_CARRIAGE.plates;
  const depth: number = width * FIELD_GUN_ESTIMATES.stockDepth;
  const arm: number = FIELD_GUN_CARRIAGE.arm / 2;
  const contact: number = -FIELD_GUN_CARRIAGE.trailContact;
  const trailEnd: number = radius - FIELD_GUN_CARRIAGE.trailEnd;
  const slope: number = Math.atan2(radius + arm, -contact);
  const run: number = Math.hypot(radius + arm, contact);
  const under: IAutoMovieVector3 = AutoMovieEngineVector3.create(
    0,
    (radius + arm) / 2,
    contact / 2,
  );
  const stockCentre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    under,
    AutoMovieEngineVector3.create(
      0,
      (depth / 2) * Math.cos(slope),
      (-depth / 2) * Math.sin(slope),
    ),
  );
  const vStock: number = width * depth * run;
  const vTrail: number = width * depth * (contact - trailEnd);
  const cheek: number = FIELD_GUN_TUBE.trunnionLength;
  const cheekLength: number = trunnions + trunnion - (base - trunnion);
  const cheekHeight: number = axis - radius;
  const vCheeks: number = 2 * cheek * cheekLength * cheekHeight;
  // The screw, of the read bar, stands on the stock's top at the base-ring's rear and reaches the breech's underside.
  const screwRadius: number = FIELD_GUN_SCREW.bar / 2;
  const screwTop: number = axis - breech;
  const screwFoot: number =
    ((radius + arm) * (base - contact)) / -contact + depth / Math.cos(slope);
  const vScrew: number =
    Math.PI * screwRadius * screwRadius * (screwTop - screwFoot);
  const wooden: number = FIELD_GUN_CARRIAGE.mass - FIELD_GUN_CARRIAGE.axleMass;
  const vWood: number = vStock + vTrail + vCheeks + vScrew;
  builder.box(
    "stock",
    AutoMovieEngineVector3.create(width, depth, run),
    stockCentre,
    {
      color: wood,
      rotation: AutoMovieEngineQuaternion.prepareAxisAngle(
        AutoMovieEngineVector3.create(1, 0, 0),
)(
        (-slope * 180) / Math.PI,
      ),
      share: (wooden * vStock) / vWood / total,
    },
  );
  builder.box(
    "trail",
    AutoMovieEngineVector3.create(width, depth, contact - trailEnd),
    AutoMovieEngineVector3.create(0, depth / 2, (contact + trailEnd) / 2),
    { color: wood, share: (wooden * vTrail) / vWood / total },
  );
  for (const [side, sign] of [
    ["left", 1],
    ["right", -1],
  ] as const)
    builder.box(
      `cheek-${side}`,
      AutoMovieEngineVector3.create(cheek, cheekHeight, cheekLength),
      AutoMovieEngineVector3.create(
        sign * (width / 2 + cheek / 2),
        (axis + radius) / 2,
        (trunnions + trunnion + base - trunnion) / 2,
      ),
      { color: wood, share: (wooden * vCheeks) / 2 / vWood / total },
    );
  builder.rod(
    "screw",
    screwRadius,
    AutoMovieEngineVector3.create(0, screwFoot, base),
    AutoMovieEngineVector3.create(0, screwTop, base),
    {
      color: iron,
      share: (wooden * vScrew) / vWood / total,
    },
  );
  builder.rod(
    "axle",
    arm,
    AutoMovieEngineVector3.create(-FIELD_GUN_CARRIAGE.axle / 2, radius, 0),
    AutoMovieEngineVector3.create(FIELD_GUN_CARRIAGE.axle / 2, radius, 0),
    {
      color: iron,
      share: FIELD_GUN_CARRIAGE.axleMass / total,
    },
  );

  // The wheels: a disc of the tire's width, its spokes through the nave, turning on the axle.
  const spoke: number = FIELD_GUN_CARRIAGE.tyre * FIELD_GUN_ESTIMATES.spoke;
  const nave: number = arm * FIELD_GUN_ESTIMATES.nave;
  const naveLength: number =
    FIELD_GUN_CARRIAGE.tyre * FIELD_GUN_ESTIMATES.naveLength;
  const vDisc: number = Math.PI * radius * radius * FIELD_GUN_CARRIAGE.tyre;
  const vSpokes: number =
    (FIELD_GUN_CARRIAGE.spokes / 2) * Math.PI * spoke * spoke * 2 * radius;
  const vNave: number = Math.PI * nave * nave * naveLength;
  const vWheel: number = vDisc + vSpokes + vNave;
  for (const [k, side, sign] of [
    [0, "left", 1],
    [1, "right", -1],
  ] as const) {
    const x: number = (sign * FIELD_GUN_CARRIAGE.track) / 2;
    const parts: string[] = [
      `wheel-${side}`,
      `nave-${side}-in`,
      `nave-${side}-out`,
    ];
    builder.rod(
      `wheel-${side}`,
      radius,
      AutoMovieEngineVector3.create(x - FIELD_GUN_CARRIAGE.tyre / 2, radius, 0),
      AutoMovieEngineVector3.create(x + FIELD_GUN_CARRIAGE.tyre / 2, radius, 0),
      {
        color: wood,
        share: (FIELD_GUN_CARRIAGE.wheelMass * vDisc) / vWheel / total,
      },
    );
    // The nave stands out from the wheel on both faces, an inner and an outer half.
    for (const [half, outward] of [
      ["in", -1],
      ["out", 1],
    ] as const)
      builder.rod(
        `nave-${side}-${half}`,
        nave,
        AutoMovieEngineVector3.create(x, radius, 0),
        AutoMovieEngineVector3.create(
          x + (outward * sign * naveLength) / 2,
          radius,
          0,
        ),
        {
          color: wood,
          share: (FIELD_GUN_CARRIAGE.wheelMass * vNave) / 2 / vWheel / total,
        },
      );
    for (let n: number = 0; n < FIELD_GUN_CARRIAGE.spokes / 2; n++) {
      const angle: number = (2 * Math.PI * n) / FIELD_GUN_CARRIAGE.spokes;
      const along: IAutoMovieVector3 = AutoMovieEngineVector3.create(
        0,
        Math.cos(angle) * radius,
        Math.sin(angle) * radius,
      );
      const hub: IAutoMovieVector3 = AutoMovieEngineVector3.create(
        x + sign * (FIELD_GUN_CARRIAGE.tyre / 2 + spoke),
        radius,
        0,
      );
      builder.rod(
        `spoke-${side}-${n}`,
        spoke,
        AutoMovieEngineVector3.subtract(hub, along),
        AutoMovieEngineVector3.add(hub, along),
        {
          color: wood,
          share:
            (FIELD_GUN_CARRIAGE.wheelMass * vSpokes) /
            (FIELD_GUN_CARRIAGE.spokes / 2) /
            vWheel /
            total,
        },
      );
      parts.push(`spoke-${side}-${n}`);
    }
    builder.affordance({
      id: k === 0 ? "leftSpin" : "rightSpin",
      kind: "knob",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(x, radius, 0),
        AutoMovieEngineVector3.create(1, 0, 0),
        AutoMovieEngineVector3.create(0, 1, 0),
      ),
      extent: null,
      travel: 360,
      parts,
      rides: "recoil",
    });
  }

  // A turn of the screw sinks its head by pitch times turns. The base ring's
  // underside fixes the elevation: its fall about the trunnions is
  // behind*sin(angle) - radius*(1-cos(angle)). This is monotone over the field
  // of fire; the inverse table makes the screw the independent input.
  const behind: number = trunnions - base;
  function sinking(degrees: number): number {
    const turn: number = (degrees * Math.PI) / 180;
    return behind * Math.sin(turn) - breech * (1 - Math.cos(turn));
  }
  const degrees: number[] = [];
  for (
    let k: number = -FIELD_GUN_CARRIAGE.depression;
    k <= FIELD_GUN_CARRIAGE.elevation;
    k++
  )
    degrees.push(k);
  const advance: number = FIELD_GUN_SCREW.pitch / 360;
  function turns(k: number): number {
    return sinking(k) / advance;
  }

  // The dependent elevation can also be named as a desired input through the
  // reversible coupling, without a second law for existing launch consumers.
  builder.affordance({
    id: "elevation",
    kind: "hinge",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, axis, trunnions),
      AutoMovieEngineVector3.create(-1, 0, 0),
      AutoMovieEngineVector3.create(0, 0, 1),
    ),
    extent: null,
    travel: FIELD_GUN_CARRIAGE.elevation,
    reverse: FIELD_GUN_CARRIAGE.depression,
    parts: ["breech", "cascabel", "chase", "trunnions"],
    rides: "recoil",
    follows: {
      type: "table",
      id: "screw",
      table: degrees.map(
        (k: number): IAutoMovieAffordanceCoupling.IPoint => ({
          leader: turns(k),
          follower: k,
        }),
      ),
      reversible: true,
    },
  });
  // The recoil: the whole gun runs back along the ground, the carriage's parts on this slider and everything else riding it.
  builder.affordance({
    id: "recoil",
    kind: "slider",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, radius, 0),
      AutoMovieEngineVector3.create(0, 1, 0),
      AutoMovieEngineVector3.create(0, 0, -1),
    ),
    extent: null,
    travel: recoil,
    parts: ["stock", "trail", "cheek-left", "cheek-right", "axle"],
  });
  builder.affordance({
    id: "muzzle",
    kind: "socket",
    direction: "along",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, axis, muzzle),
      AutoMovieEngineVector3.create(0, 0, 1),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    // The bore runs its read length in from the muzzle's face.
    depth: FIELD_GUN_TUBE.boreLength,
    rides: "elevation",
  });

  // The vent: from its entry a quarter of the bore's diameter ahead of the bore's bottom, up through the metal at 80 degrees to the axis, leaning to the rear, to the breech's top.
  const entry: number =
    muzzle - FIELD_GUN_TUBE.boreLength + FIELD_GUN_TUBE.bore / 4;
  const rise: number = breech - FIELD_GUN_TUBE.bore / 2;
  const lean: number = (FIELD_GUN_VENT * Math.PI) / 180;
  const orifice: IAutoMovieVector3 = AutoMovieEngineVector3.create(
    0,
    axis + breech,
    entry - rise / Math.tan(lean),
  );
  const out: IAutoMovieVector3 = AutoMovieEngineVector3.create(
    0,
    Math.sin(lean),
    -Math.cos(lean),
  );
  builder.affordance({
    id: "vent",
    kind: "socket",
    direction: "along",
    frame: AutoMovieArchetypeFrame.facing(
      orifice,
      out,
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    rides: "elevation",
  });
  const eye: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    orifice,
    AutoMovieEngineVector3.scale(out, FIELD_GUN_SERVICE.tube),
  );
  builder.affordance({
    id: "primer",
    kind: "socket",
    direction: "along",
    frame: AutoMovieArchetypeFrame.facing(
      eye,
      out,
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    rides: "elevation",
  });
  // The lanyard's toggle, its 12 ft run straight back from the primer's eye at the eye's height, a slider the firing hand draws back by the friction wire's length, which pulls it out and fires the primer.
  builder.affordance({
    id: "lanyard",
    kind: "slider",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(
        0,
        eye.y,
        eye.z - FIELD_GUN_SERVICE.lanyard,
      ),
      AutoMovieEngineVector3.create(0, 1, 0),
      AutoMovieEngineVector3.create(0, 0, -1),
    ),
    extent: null,
    grip: "power",
    aperture: FIELD_GUN_SERVICE.toggle.diameter,
    length: FIELD_GUN_SERVICE.toggle.length,
    travel: FIELD_GUN_SERVICE.wire,
  });

  // Travel resolves before spatial parentage: the slider reads the screw's
  // turn, then the screw's handle rides that translated head.
  builder.affordance({
    id: "screwRise",
    kind: "slider",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, screwTop, base),
      AutoMovieEngineVector3.create(0, 0, 1),
      AutoMovieEngineVector3.create(0, -1, 0),
    ),
    extent: null,
    travel: turns(FIELD_GUN_CARRIAGE.elevation) * advance,
    reverse: -turns(-FIELD_GUN_CARRIAGE.depression) * advance,
    parts: ["screw"],
    rides: "recoil",
    follows: {
      type: "ratio",
      id: "screw",
      ratio: advance,
    },
  });
  builder.affordance({
    id: "screw",
    kind: "knob",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, screwTop, base),
      AutoMovieEngineVector3.create(0, 1, 0),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    travel: turns(FIELD_GUN_CARRIAGE.elevation),
    reverse: -turns(-FIELD_GUN_CARRIAGE.depression),
    rides: "screwRise",
  });
  // The trail's end, where the handspike bears.
  builder.affordance({
    id: "trail",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, depth, trailEnd),
    ),
    extent: null,
    width,
    rides: "recoil",
  });
  // The trail handspike shipped in the trail's end, its read length running back along the trail, `FIELD_GUN_ESTIMATES.handspike` of it behind the end; the limber's pintle takes the trail's end from below, and the axle's middle is where the carriage is drawn from.
  builder.affordance({
    id: "handspike",
    kind: "handle",
    symmetry: "none",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(
        0,
        depth,
        trailEnd -
          (FIELD_GUN_SERVICE.handspike * FIELD_GUN_ESTIMATES.handspike) / 2,
      ),
      AutoMovieEngineVector3.create(0, 1, 0),
      AutoMovieEngineVector3.create(0, 0, -1),
    ),
    extent: null,
    grip: "power",
    aperture: depth,
    length: FIELD_GUN_SERVICE.handspike * FIELD_GUN_ESTIMATES.handspike,
    rides: "recoil",
  });
  builder.affordance({
    id: "limber",
    kind: "socket",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, 0, trailEnd),
      AutoMovieEngineVector3.create(0, -1, 0),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    rides: "recoil",
  });
  builder.affordance({
    id: "axle",
    kind: "socket",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, radius, 0),
      AutoMovieEngineVector3.create(0, 1, 0),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    rides: "recoil",
  });
  // Each wheel's top, where a cannoneer takes the rim from the wheel's outer face to run the gun up, the hand closing across the tyre; it turns with the wheel.
  for (const [id, spin, sign] of [
    ["leftWheel", "leftSpin", 1],
    ["rightWheel", "rightSpin", -1],
  ] as const)
    builder.affordance({
      id,
      kind: "handle",
      symmetry: "none",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(
          (sign * FIELD_GUN_CARRIAGE.track) / 2,
          2 * radius,
          0,
        ),
        AutoMovieEngineVector3.create(sign, 0, 0),
        AutoMovieEngineVector3.create(0, 0, 1),
      ),
      extent: null,
      grip: "power",
      aperture: FIELD_GUN_CARRIAGE.tyre,
      length: FIELD_GUN_CARRIAGE.tyre,
      rides: spin,
    });
}
