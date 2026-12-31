import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartFrameFacing,
} from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeTurnstile } from "../../../models/architecture/interior/AutoMovieArchetypeTurnstile";
import { AutoMovieArchetypePart } from "../../../models/core/AutoMovieArchetypePart";
import { quotient } from "../../authored-measures/quotient";
import type { IPartContact } from "../mechanism/IPartContact";
import type { IPartMember } from "../mechanism/IPartMember";
import type { IPartSolid } from "../mechanism/IPartSolid";
import { MATERIAL_FINISH } from "../mechanism/MATERIAL_FINISH";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { blockSolid } from "../mechanism/blockSolid";
import { boxSolid } from "../mechanism/boxSolid";
import { AutoMovieArchetypeCoupling } from "../../../primitives/physics/AutoMovieArchetypeCoupling";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { facing } from "../mechanism/facing";
import { heft } from "../mechanism/heft";
import { minus } from "../mechanism/minus";
import { padContact } from "../mechanism/padContact";
import { passageContact } from "../mechanism/passageContact";
import { plus } from "../mechanism/plus";
import { releasing } from "../mechanism/releasing";
import { sized } from "../mechanism/sized";
import { times } from "../mechanism/times";
import { tubeSolid } from "../mechanism/tubeSolid";

type Shared = Exclude<AutoMovieArchetypeTurnstile.Shared, "mass">;

const SIDES = [
  ["left", 1],
  ["right", -1],
] as const;

const IDENTITY_FRAME = {
  xyz: [0, 0, 0] as const,
  xyzw: [0, 0, 0, 1] as const,
};

/** Declare a gate across a passage along `Z`, which a person enters from `-Z`. */
export function declareTurnstilePart(params: AutoMovieArchetypeTurnstile.IPartParams): IAutoMoviePartAssembly {
  return params.kind === "tripod" ? tripod(params) : flap(params);
}

/**
 * Three arms on a hub that leans out of the cabinet and down, half a right angle, so one of them
 * lies level across the passage while the other two hang.
 */
function tripod(params: AutoMovieArchetypeTurnstile.ITripodPartParams): IAutoMoviePartAssembly {
  const { kind: _kind, farCabinet = false, mass, drawings, ...stated } = params;
  const size = sized<Shared | AutoMovieArchetypeTurnstile.Tripod>(AutoMovieArchetypeTurnstile.REFERENCE.tripod, stated);
  const { passageWidth, armHeight, hubReach, armLength } = size;
  const cabinets = cabinetsOf(size, farCabinet ? ["left", "right"] : ["right"]);
  const radius: PartMeasure = times(0.5, size.hubDiameter);
  const bar: PartMeasure = times(0.5, size.armDiameter);
  const face: PartMeasure = times(-0.5, passageWidth);
  const head: PartPoint = [plus(face, hubReach), armHeight, 0];
  // The leaning hub extends back into the cabinet so its end leaves no gap.
  const hubLength: PartMeasure = quotient(plus(hubReach, radius), { function: "cos", of: 45 });
  const hubFrame: IAutoMovieModelDeclaration.IBind<IAutoMoviePartFrameFacing, string> = {
    type: "facing",
    xyz: head,
    out: [1, -1, 0],
    along: [-1, -1, 0],
  };
  const armBarFrame: IAutoMovieModelDeclaration.IBind<IAutoMoviePartFrameFacing, string> = {
    type: "facing",
    xyz: [0, times(0.5, radius), 0],
    out: [-1, 0, 0],
    along: [0, 1, 0],
  };
  const finish = MATERIAL_FINISH.stainlessSteel;
  const armDrawing = drawings?.["barrierArm-arm0"] ?? drawings?.["barrierArm-arm"];
  const hubDrawing = drawings?.["barrierArm-hub"];
  const headDrawing = drawings?.["barrierArm-head"];
  const singleArm: IAutoMoviePartAssembly = AutoMovieArchetypePart.assemble({
    base: "root",
    uses: {
      root: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.frame({
          base: { frame: IDENTITY_FRAME, accepts: "base" },
          mount: {
            frame: {
              type: "turns",
              xyz: [0, 0, 0],
              turns: [{ axis: "z", degrees: 45 }],
            },
            accepts: "support",
          },
        }),
      ),
      bar: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.leaf({
          element: {
            shape: { type: "cylinder", radius: bar, height: armLength },
            material: "stainlessSteel",
            ...finish,
            weight: { type: "allocated", share: 1 },
          },
          ports: {
            origin: {
              frame: { xyz: [0, times(-0.5, armLength), 0], xyzw: [0, 0, 0, 1] },
              accepts: "base",
            },
            armBar: { frame: armBarFrame, accepts: "support" },
          },
          sites: {
            armBar: AutoMovieArchetypeContact.of({
              frame: armBarFrame,
              shape: { type: "grip", length: minus(armLength, radius), radius: bar },
            }),
          },
          ...(armDrawing === undefined ? {} : { drawing: armDrawing }),
        }),
      ),
    },
    joins: {
      bar: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", "mount"), AutoMovieArchetypePart.ref("bar", "origin")),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("root", "base"),
      armBar: AutoMovieArchetypePart.ref("bar", "armBar"),
    },
    sites: {
      armBar: AutoMovieArchetypePart.ref("bar", "armBar"),
    },
  });
  const rotor: IAutoMoviePartAssembly = AutoMovieArchetypePart.assemble({
    base: "pivot",
    uses: {
      pivot: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.frame({
          base: { frame: IDENTITY_FRAME, accepts: "base" },
          shaft: {
            frame: { xyz: [0, times(-0.5, hubLength), 0], xyzw: [0, 0, 0, 1] },
            accepts: "support",
          },
          head: { frame: IDENTITY_FRAME, accepts: "support" },
        }),
      ),
      hub: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.leaf({
          element: {
            shape: { type: "cylinder", radius, height: hubLength },
            material: "stainlessSteel",
            ...finish,
            weight: { type: "allocated", share: 3 },
          },
          ports: { origin: { frame: IDENTITY_FRAME, accepts: "base" } },
          ...(hubDrawing === undefined ? {} : { drawing: hubDrawing }),
        }),
      ),
      head: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.leaf({
          element: {
            shape: { type: "sphere", radius },
            material: "stainlessSteel",
            ...finish,
            weight: { type: "allocated", share: 1.5 },
          },
          ports: { origin: { frame: IDENTITY_FRAME, accepts: "base" } },
          ...(headDrawing === undefined ? {} : { drawing: headDrawing }),
        }),
      ),
      arms: AutoMovieArchetypePart.use(singleArm, {
        course: {
          shape: { type: "circle" },
          count: 3,
          keys: ["arm0", "arm1", "arm2"],
        },
      }),
    },
    joins: {
      hub: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("pivot", "shaft"), AutoMovieArchetypePart.ref("hub", "origin")),
      head: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("pivot", "head"), AutoMovieArchetypePart.ref("head", "origin")),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("pivot", "base"),
      armBar: AutoMovieArchetypePart.ref("arms", "armBar", "arm0"),
    },
    sites: {
      armBar: AutoMovieArchetypePart.ref("arms", "armBar", "arm0"),
    },
  });
  const baseCabinets: IAutoMoviePartAssembly = declareMechanismPart({
    members: { body: cabinets },
    drawings,
  });
  return AutoMovieArchetypePart.assemble({
    base: "frame",
    uses: {
      frame: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.frame({
          base: { frame: IDENTITY_FRAME, accepts: "base" },
          cabinets: { frame: IDENTITY_FRAME, accepts: "support" },
          hubAxis: { frame: hubFrame, accepts: "support" },
        }),
      ),
      cabinets: AutoMovieArchetypePart.use(baseCabinets),
      rotor: AutoMovieArchetypePart.use(rotor),
    },
    joins: {
      cabinets: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "cabinets"), AutoMovieArchetypePart.ref("cabinets", "base")),
      barrierArm: {
        type: "hinge",
        from: AutoMovieArchetypePart.ref("frame", "hubAxis"),
        to: AutoMovieArchetypePart.ref("rotor", "base"),
        range: [0, 360],
      },
    },
    ports: {
      base: AutoMovieArchetypePart.ref("frame", "base"),
      cardReader: AutoMovieArchetypePart.ref("cabinets", "cardReader"),
      passageCorridor: AutoMovieArchetypePart.ref("cabinets", "passageCorridor"),
      armBar: AutoMovieArchetypePart.ref("rotor", "armBar"),
    },
    sites: {
      cardReader: AutoMovieArchetypePart.ref("cabinets", "cardReader"),
      passageCorridor: AutoMovieArchetypePart.ref("cabinets", "passageCorridor"),
      armBar: AutoMovieArchetypePart.ref("rotor", "armBar"),
    },
    controls: {
      barrierArm: { joint: "barrierArm" },
      release: { channel: "release" },
    },
    rig: {
      channels: [releasing("release")],
      couplings: [
        {
          // A person pushes the arms on and never back beyond the last one.
          type: "sum",
          id: "barrierArmPawl",
          terms: [{ coordinate: { of: "barrierArm" }, factor: 1 }],
          range: { least: 0, most: 360 },
          oneWay: { toward: "greater", pitch: 120 },
        },
        ...[0, 120, 240].map((angle) => {
          const caught = { least: angle, most: angle };
          return {
            type: "sum" as const,
            id: `barrierArmCatch${angle}`,
            terms: [{ coordinate: { of: "barrierArm" }, factor: 1 }],
            range: caught,
            while: [
              { coordinate: { of: "barrierArm" }, range: caught },
              { coordinate: { of: "release" }, range: { least: 0, most: 0 } },
            ],
          };
        }),
      ],
    },
    totalKg: mass ?? AutoMovieArchetypeTurnstile.REFERENCE.tripod.mass,
  });
}

/** Two leaves that meet across the passage, each on a post beside its cabinet. */
function flap(params: AutoMovieArchetypeTurnstile.IFlapPartParams): IAutoMoviePartAssembly {
  const { kind: _kind, build, mass, drawings, ...stated } = params;
  const { swing } = { ...AutoMovieArchetypeTurnstile.BUILD, ...build };
  const size = sized<Shared | AutoMovieArchetypeTurnstile.Flap>(AutoMovieArchetypeTurnstile.REFERENCE.flap, stated);
  const { passageWidth, leafHeight, leafClearance: low, postDiameter, bearingHeight } = size;
  const radius: PartMeasure = times(0.5, postDiameter);
  const axis: PartMeasure = minus(times(0.5, passageWidth), radius);
  const high: PartMeasure = plus(low, leafHeight);
  const leaf: PartMeasure = minus(axis, times(0.5, size.leafGap));
  const cabinets = cabinetsOf(size, ["left", "right"], times(2, postDiameter));
  const bearings: Record<string, IPartSolid> = {};
  const leaves: Record<string, IPartMember> = {};
  for (const [side, sign] of SIDES) {
    const x: PartMeasure = times(sign, axis);
    const middle: PartMeasure = times(sign, minus(axis, times(0.5, leaf)));
    const height: PartMeasure = plus(low, times(0.5, leafHeight));
    for (const [end, y] of [
      ["Low", minus(low, times(0.5, bearingHeight))],
      ["High", plus(high, times(0.5, bearingHeight))],
    ] as const)
      bearings[`${side}Bearing${end}`] = boxSolid(
        "stainlessSteel",
        [postDiameter, bearingHeight, postDiameter],
        [x, y, 0],
        heft(0.3),
      );
    leaves[`${side}PaddleLeaf`] = {
      joint: {
        type: "hinge",
        at: [x, low, 0],
        // Both open away from the person who enters.
        turn: facing(sign === 1 ? "+y" : "-y", sign === 1 ? "-x" : "+x"),
        range: [0, swing],
      },
      solids: {
        post: tubeSolid("stainlessSteel", [radius, 0], leafHeight, [x, low, 0], heft(3)),
        pane: boxSolid(
          "glass",
          [leaf, leafHeight, size.leafThickness],
          [middle, height, 0],
          heft(5),
        ),
      },
      sites: {
        [`${side}LeafFace`]: padContact(
          [leaf, leafHeight],
          [middle, height, times(-0.5, size.leafThickness)],
          facing("-z"),
        ),
      },
    };
  }
  return declareMechanismPart({
    members: {
      body: { ...cabinets, solids: { ...cabinets.solids, ...bearings } },
      ...leaves,
    },
    channels: [releasing("release")],
    couplings: ["leftPaddleLeaf", "rightPaddleLeaf"].map((follower) =>
      AutoMovieArchetypeCoupling.hold({
        id: `${follower}Catch`, held: follower,
        while: [{ by: "release", from: 0, to: 0 }],
      }),
    ),
    pairs: [
      ["leftPaddleLeaf", "rightPaddleLeaf"],
      ["leftLeafFace", "rightLeafFace"],
    ],
    totalKg: mass ?? AutoMovieArchetypeTurnstile.REFERENCE.flap.mass,
    drawings,
  });
}

/**
 * The cabinets beside the passage, each with round upper ends between a plinth and a glass lid,
 * and the card reader at the entrance of the right one.
 *
 * @param taken How much of the width of the passage the barrier takes when it is open.
 */
function cabinetsOf(
  size: Readonly<Record<Shared, PartMeasure>>,
  stands: readonly ("left" | "right")[],
  taken: PartMeasure = 0,
): Readonly<{
  solids: Readonly<Record<string, IPartSolid>>;
  sites: Readonly<Record<string, IPartContact>>;
}> {
  const { passageWidth, cabinetWidth, cabinetHeight, plinthHeight, endRadius } = size;
  const { cabinetRecess: recess, readerWidth, readerLength } = size;
  const half: PartMeasure = times(0.5, size.cabinetLength);
  const near: PartMeasure = times(0.5, passageWidth);
  const lid: PartMeasure = minus(cabinetHeight, size.lidThickness);
  const crown: PartMeasure = minus(lid, endRadius);
  const solids: Record<string, IPartSolid> = {};
  const span = (side: "left" | "right", inset: PartMeasure): [PartMeasure, PartMeasure] =>
    side === "left"
      ? [plus(near, inset), minus(plus(near, cabinetWidth), inset)]
      : [minus(inset, near, cabinetWidth), minus(times(-1, near), inset)];
  for (const side of stands) {
    const [west, east] = span(side, 0);
    const [from, to] = span(side, recess);
    solids[`${side}Plinth`] = blockSolid(
      "steel",
      [from, 0, minus(recess, half)],
      [to, plinthHeight, minus(half, recess)],
      heft(6),
    );
    solids[`${side}Cabinet`] = blockSolid(
      "stainlessSteel",
      [west, plinthHeight, times(-1, half)],
      [east, crown, half],
      heft(36),
    );
    solids[`${side}Crown`] = blockSolid(
      "stainlessSteel",
      [west, crown, minus(endRadius, half)],
      [east, lid, minus(half, endRadius)],
      heft(3),
    );
    // The axis of each round end lies across the passage.
    for (const [end, z, arc] of [
      ["Front", minus(half, endRadius), { from: 0, to: 90 }],
      ["Back", minus(endRadius, half), { from: 90, to: 180 }],
    ] as const)
      solids[`${side}${end}`] = {
        material: "stainlessSteel",
        at: [west, crown, z],
        turn: facing("+x", "+z"),
        shape: {
          type: "tube",
          arc,
          stations: [
            { y: 0, outer: endRadius, inner: 0 },
            { y: cabinetWidth, outer: endRadius, inner: 0 },
          ],
        },
        ...heft(0.5),
      };
    solids[`${side}Lid`] = blockSolid(
      "glass",
      [from, lid, minus(endRadius, half)],
      [to, cabinetHeight, minus(half, endRadius)],
      heft(1.5),
    );
  }
  const across: PartMeasure = times(-1, plus(near, times(0.5, cabinetWidth)));
  const reader: PartMeasure = plus(
    minus(endRadius, half),
    size.readerInset,
    times(0.5, readerLength),
  );
  solids.reader = boxSolid(
    "abs",
    [readerWidth, size.readerHeight, readerLength],
    [across, plus(cabinetHeight, times(0.5, size.readerHeight)), reader],
    heft(0.4),
  );
  return {
    solids,
    sites: {
      cardReader: padContact(
        [readerWidth, readerLength],
        [across, plus(cabinetHeight, size.readerHeight), reader],
        facing("+y"),
      ),
      passageCorridor: passageContact(
        [minus(passageWidth, taken), cabinetHeight],
        [0, 0, 0],
        facing("+y"),
      ),
    },
  };
}
