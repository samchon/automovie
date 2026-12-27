import type {
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartFixed,
  IAutoMoviePartLeaf,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { scaled } from "../../../internal/authored-measures/scaled";
import { PART_FRAMES } from "../../../internal/part-templates/PART_FRAMES";
import { asPartUse } from "../../../internal/part-templates/asPartUse";
import { partPort } from "../../../internal/part-templates/partPort";
import { AutoMovieArchetypePart as A } from "../../core/AutoMovieArchetypePart";
import type { PartMeasure } from "./PartMeasure";
import { declareLimbChainPart } from "./declareLimbChainPart";
import { declareMirrorSymmetry } from "./declareMirrorSymmetry";

/**
 * Pure declarative quadruped assembly preserving shared bone hierarchy, species proportions,
 * sagittal symmetry, contact sites, and optional tack/load mounts without hidden calculations.
 */
export function declareQuadrupedPart(input: {
  /** Height at the withers in metres (symbolic or scalar). */
  readonly withersHeight: PartMeasure;
  /** Heart girth circumference in metres (symbolic or scalar). */
  readonly girth: PartMeasure;
  /** Total body mass in kilograms. */
  readonly massKg: number;
  /** Relative body proportions as dimensionless shares of `withersHeight`. */
  readonly proportions?: {
    readonly trunkLength?: number;
    readonly hindquartersLength?: number;
    readonly neckLength?: number;
    readonly headLength?: number;
    readonly tailLength?: number;
    readonly trackHalf?: number;
    readonly upperLimb?: number;
    readonly lowerLimb?: number;
    readonly cannon?: number;
    readonly pastern?: number;
    readonly limbRadius?: number;
    readonly neckRadius?: number;
    readonly headRadius?: number;
    readonly tailRadius?: number;
  };
  /** Coat material identifier. */
  readonly material?: string;
  /** Foot contact material identifier. */
  readonly footMaterial?: string;
  /** Optional ear assembly attached to the head (`leftEar`/`rightEar` ports). */
  readonly ears?: IAutoMoviePart | IAutoMoviePartUse;
  /** Optional dorsal humps (e.g., dromedary or Bactrian camel). */
  readonly humps?: readonly {
    readonly key: string;
    readonly radiusShare: number;
    readonly behindShare: number;
    readonly riseShare?: number;
  }[];
  /** Optional paired cranial appendages (antlers or horns). */
  readonly cranialPair?: {
    readonly kind: "antlers" | "horns";
    readonly length: PartMeasure;
    readonly radius: PartMeasure;
    readonly tines?: number;
  };
  /** Optional equipment or load mount attached to `saddleMount`. */
  readonly saddleAttachment?: IAutoMoviePart | IAutoMoviePartUse;
  /** Optional halter/headgear attached to `headgearMount`. */
  readonly headAttachment?: IAutoMoviePart | IAutoMoviePartUse;
  /** Optional yoke/harness attached to `hitchMount`. */
  readonly neckAttachment?: IAutoMoviePart | IAutoMoviePartUse;
  /** Optional high-detail skin or body drawing on the trunk. */
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
}): IAutoMoviePartAssembly {
  const w = input.withersHeight;
  const p = input.proportions ?? {};
  const material: string = input.material ?? "hide";
  const trunkLen = scaled(p.trunkLength ?? 0.62, w);
  const halfTrunk = scaled((p.trunkLength ?? 0.62) * 0.5, w);
  const hindLen = scaled(p.hindquartersLength ?? 0.28, w);
  // Barrel radius from girth ratio without folding symbolic expressions.
  const barrelRadius = scaled(0.16, input.girth);
  const neckLen = scaled(p.neckLength ?? 0.42, w);
  const neckRadius = scaled(p.neckRadius ?? 0.1, w);
  const headLen = scaled(p.headLength ?? 0.34, w);
  const headRadius = scaled(p.headRadius ?? 0.085, w);
  const tailSegLen = scaled((p.tailLength ?? 0.45) / 3, w);
  const tailRadius = scaled(p.tailRadius ?? 0.025, w);
  const trackHalf = scaled(p.trackHalf ?? 0.14, w);
  const hipHeight = scaled(0.66, w);

  const upperLen = scaled(p.upperLimb ?? 0.2, w);
  const lowerLen = scaled(p.lowerLimb ?? 0.22, w);
  const cannonLen = scaled(p.cannon ?? 0.16, w);
  const pasternLen = scaled(p.pastern ?? 0.08, w);
  const limbRadius = scaled(p.limbRadius ?? 0.04, w);

  const groundFrame = A.frame({
    base: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
    trunkOrigin: partPort([0, hipHeight, 0], "support", PART_FRAMES.IDENTITY),
  });

  const trunkLeaf: IAutoMoviePartLeaf = A.leaf({
    element: {
      shape: {
        type: "box",
        width: scaled(2, barrelRadius),
        height: scaled(2, barrelRadius),
        depth: trunkLen,
      },
      material,
      weight: { type: "allocated", share: 0.42 },
    },
    ports: {
      center: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
      rear: partPort([0, 0, scaled(-1, halfTrunk)], "support", PART_FRAMES.Y_TO_NEG_Z),
      neckRoot: partPort([0, scaled(0.5, barrelRadius), halfTrunk], "support", PART_FRAMES.Y_TO_POS_X),
      leftShoulder: partPort([trackHalf, scaled(-0.2, barrelRadius), halfTrunk], "support", PART_FRAMES.IDENTITY),
      rightShoulder: partPort([scaled(-1, trackHalf), scaled(-0.2, barrelRadius), halfTrunk], "support", PART_FRAMES.IDENTITY),
      saddleMount: partPort([0, barrelRadius, 0], "support", PART_FRAMES.IDENTITY),
      leftLoadMount: partPort([barrelRadius, 0, 0], "support", PART_FRAMES.Y_TO_POS_X),
      rightLoadMount: partPort([scaled(-1, barrelRadius), 0, 0], "support", PART_FRAMES.Y_TO_NEG_X),
      hitchMount: partPort([0, scaled(0.25, barrelRadius), halfTrunk], "support", PART_FRAMES.Y_TO_POS_Z),
    },
    sites: {
      saddle: {
        frame: { xyz: [0, barrelRadius, 0], xyzw: PART_FRAMES.IDENTITY },
        surface: { type: "rectangle", width: scaled(1.5, barrelRadius), depth: scaled(0.6, trunkLen) },
      },
      leftGroom: {
        frame: { xyz: [barrelRadius, 0, 0], xyzw: PART_FRAMES.Y_TO_POS_X },
        surface: { type: "rectangle", width: trunkLen, depth: scaled(1.4, barrelRadius) },
      },
      rightGroom: {
        frame: { xyz: [scaled(-1, barrelRadius), 0, 0], xyzw: PART_FRAMES.Y_TO_NEG_X },
        surface: { type: "rectangle", width: trunkLen, depth: scaled(1.4, barrelRadius) },
      },
      sternum: {
        frame: { xyz: [0, scaled(-1, barrelRadius), 0], xyzw: PART_FRAMES.Y_TO_NEG_Y },
        surface: { type: "rectangle", width: scaled(1.2, barrelRadius), depth: scaled(0.7, trunkLen) },
      },
    },
    ...(input.drawing !== undefined ? { drawing: input.drawing } : {}),
  });

  const hindquartersLeaf: IAutoMoviePartLeaf = A.leaf({
    element: {
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: barrelRadius, inner: 0 },
          { y: hindLen, outer: scaled(0.85, barrelRadius), inner: 0 },
        ],
      },
      material,
      weight: { type: "allocated", share: 0.22 },
    },
    ports: {
      front: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
      leftHip: partPort([trackHalf, scaled(0.5, hindLen), 0], "support", PART_FRAMES.Y_TO_POS_Z),
      rightHip: partPort([scaled(-1, trackHalf), scaled(0.5, hindLen), 0], "support", PART_FRAMES.Y_TO_POS_Z),
      tailRoot: partPort([0, hindLen, scaled(0.3, barrelRadius)], "support", PART_FRAMES.Y_TO_POS_X),
    },
    sites: {
      haunches: {
        frame: { xyz: [0, hindLen, 0], xyzw: PART_FRAMES.IDENTITY },
        surface: { type: "round", radius: scaled(0.85, barrelRadius) },
      },
    },
  });

  const neckLeaf: IAutoMoviePartLeaf = A.leaf({
    element: {
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: neckRadius, inner: 0 },
          { y: neckLen, outer: scaled(0.8, neckRadius), inner: 0 },
        ],
      },
      material,
      weight: { type: "allocated", share: 0.08 },
    },
    ports: {
      root: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
      poll: partPort([0, neckLen, 0], "support", PART_FRAMES.Y_TO_POS_X),
      leadMount: partPort([0, scaled(0.5, neckLen), 0], "support", PART_FRAMES.IDENTITY),
    },
  });

  const headLeaf: IAutoMoviePartLeaf = A.leaf({
    element: {
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: headRadius, inner: 0 },
          { y: headLen, outer: scaled(0.55, headRadius), inner: 0 },
        ],
      },
      material,
      weight: { type: "allocated", share: 0.06 },
    },
    ports: {
      poll: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
      headgearMount: partPort([0, scaled(0.3, headLen), 0], "support", PART_FRAMES.IDENTITY),
      earsMount: partPort([0, scaled(0.1, headLen), scaled(0.8, headRadius)], "support", PART_FRAMES.IDENTITY),
      leftCrown: partPort([scaled(0.55, headRadius), scaled(0.15, headLen), scaled(0.8, headRadius)], "support", PART_FRAMES.IDENTITY),
      rightCrown: partPort([scaled(-0.55, headRadius), scaled(0.15, headLen), scaled(0.8, headRadius)], "support", PART_FRAMES.IDENTITY),
    },
    sites: {
      poll: {
        frame: { xyz: [0, 0, scaled(0.9, headRadius)], xyzw: PART_FRAMES.Y_TO_POS_Z },
        surface: { type: "round", radius: scaled(0.6, headRadius) },
      },
      headgear: {
        frame: { xyz: [0, scaled(0.3, headLen), 0], xyzw: PART_FRAMES.IDENTITY },
        surface: { type: "round", radius: headRadius },
      },
      muzzle: {
        frame: { xyz: [0, headLen, 0], xyzw: PART_FRAMES.IDENTITY },
        surface: { type: "round", radius: scaled(0.55, headRadius) },
      },
    },
  });

  const neckAdapter = A.frame({
    pin: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
    axis: partPort([0, 0, 0], "support", PART_FRAMES.Y_TO_POS_Z),
  });
  const headAdapter = A.frame({
    pin: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
    axis: partPort([0, 0, 0], "support", PART_FRAMES.Y_TO_POS_Z),
  });

  const makeTailSeg = (share: number): IAutoMoviePartLeaf =>
    A.leaf({
      element: {
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: tailRadius, inner: 0 },
            { y: tailSegLen, outer: scaled(0.85, tailRadius), inner: 0 },
          ],
        },
        material,
        weight: { type: "allocated", share },
      },
      ports: {
        top: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
        end: partPort([0, tailSegLen, 0], "support", PART_FRAMES.Y_TO_POS_X),
      },
    });

  const makeForeLimb = (side: "left" | "right"): IAutoMoviePartAssembly =>
    declareLimbChainPart({
      material,
      footMaterial: input.footMaterial,
      bones: [
        { key: "humerus", jointName: `${side}ForeHumerus`, length: upperLen, radius: limbRadius, range: [-55, 55], share: 0.015 },
        { key: "radius", jointName: `${side}ForeRadius`, length: lowerLen, radius: scaled(0.85, limbRadius), range: [-10, 95], share: 0.012 },
        { key: "cannon", jointName: `${side}ForeCannon`, length: cannonLen, radius: scaled(0.7, limbRadius), range: [-130, 10], share: 0.008 },
        { key: "pastern", jointName: `${side}ForePastern`, length: pasternLen, radius: scaled(0.65, limbRadius), range: [-45, 45], share: 0.005 },
      ],
    });

  const makeHindLimb = (side: "left" | "right"): IAutoMoviePartAssembly =>
    declareLimbChainPart({
      material,
      footMaterial: input.footMaterial,
      bones: [
        { key: "femur", jointName: `${side}HindFemur`, length: upperLen, radius: scaled(1.1, limbRadius), range: [-55, 55], share: 0.018 },
        { key: "tibia", jointName: `${side}HindTibia`, length: lowerLen, radius: scaled(0.85, limbRadius), range: [-95, 10], share: 0.012 },
        { key: "cannon", jointName: `${side}HindCannon`, length: cannonLen, radius: scaled(0.7, limbRadius), range: [-10, 120], share: 0.008 },
        { key: "pastern", jointName: `${side}HindPastern`, length: pasternLen, radius: scaled(0.65, limbRadius), range: [-45, 45], share: 0.005 },
      ],
    });

  const uses: Record<string, IAutoMoviePartUse> = {
    ground: A.use(groundFrame),
    trunk: A.use(trunkLeaf),
    hindquarters: A.use(hindquartersLeaf),
    neckAdapter: A.use(neckAdapter),
    neck: A.use(neckLeaf),
    headAdapter: A.use(headAdapter),
    head: A.use(headLeaf),
    tail: A.use(makeTailSeg(0.007)),
    tailMiddle: A.use(makeTailSeg(0.005)),
    tailTip: A.use(makeTailSeg(0.003)),
    leftFore: A.use(makeForeLimb("left")),
    rightFore: A.use(makeForeLimb("right")),
    leftHind: A.use(makeHindLimb("left")),
    rightHind: A.use(makeHindLimb("right")),
  };

  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {
    trunkMount: A.fixed(A.ref("ground", "trunkOrigin"), A.ref("trunk", "center")),
    hindquarters: A.hinge(A.ref("trunk", "rear"), A.ref("hindquarters", "front"), [-20, 20]),
    neck: A.hinge(A.ref("trunk", "neckRoot"), A.ref("neckAdapter", "pin"), [-45, 45]),
    neckAlign: A.fixed(A.ref("neckAdapter", "axis"), A.ref("neck", "root")),
    head: A.hinge(A.ref("neck", "poll"), A.ref("headAdapter", "pin"), [-60, 45]),
    headAlign: A.fixed(A.ref("headAdapter", "axis"), A.ref("head", "poll")),
    tail: A.hinge(A.ref("hindquarters", "tailRoot"), A.ref("tail", "top"), [-45, 90]),
    tailMiddle: A.hinge(A.ref("tail", "end"), A.ref("tailMiddle", "top"), [-45, 45]),
    tailTip: A.hinge(A.ref("tailMiddle", "end"), A.ref("tailTip", "top"), [-45, 45]),
    leftForeMount: A.fixed(A.ref("trunk", "leftShoulder"), A.ref("leftFore", "base")),
    rightForeMount: A.fixed(A.ref("trunk", "rightShoulder"), A.ref("rightFore", "base")),
    leftHindMount: A.fixed(A.ref("hindquarters", "leftHip"), A.ref("leftHind", "base")),
    rightHindMount: A.fixed(A.ref("hindquarters", "rightHip"), A.ref("rightHind", "base")),
  };

  const ports: Record<string, IAutoMoviePartRef> = {
    base: A.ref("ground", "base"),
    saddleMount: A.ref("trunk", "saddleMount"),
    leftLoadMount: A.ref("trunk", "leftLoadMount"),
    rightLoadMount: A.ref("trunk", "rightLoadMount"),
    hitchMount: A.ref("trunk", "hitchMount"),
    leadMount: A.ref("neck", "leadMount"),
    headgearMount: A.ref("head", "headgearMount"),
  };

  const controls: Record<string, IAutoMoviePartAssembly.Control> = {
    hindquarters: { joint: "hindquarters" },
    neck: { joint: "neck" },
    head: { joint: "head" },
    tail: { joint: "tail" },
    tailMiddle: { joint: "tailMiddle" },
    tailTip: { joint: "tailTip" },
    leftForeHumerus: A.ref("leftFore", "leftForeHumerus"),
    leftForeRadius: A.ref("leftFore", "leftForeRadius"),
    leftForeCannon: A.ref("leftFore", "leftForeCannon"),
    leftForePastern: A.ref("leftFore", "leftForePastern"),
    rightForeHumerus: A.ref("rightFore", "rightForeHumerus"),
    rightForeRadius: A.ref("rightFore", "rightForeRadius"),
    rightForeCannon: A.ref("rightFore", "rightForeCannon"),
    rightForePastern: A.ref("rightFore", "rightForePastern"),
    leftHindFemur: A.ref("leftHind", "leftHindFemur"),
    leftHindTibia: A.ref("leftHind", "leftHindTibia"),
    leftHindCannon: A.ref("leftHind", "leftHindCannon"),
    leftHindPastern: A.ref("leftHind", "leftHindPastern"),
    rightHindFemur: A.ref("rightHind", "rightHindFemur"),
    rightHindTibia: A.ref("rightHind", "rightHindTibia"),
    rightHindCannon: A.ref("rightHind", "rightHindCannon"),
    rightHindPastern: A.ref("rightHind", "rightHindPastern"),
  };

  const sites: Record<string, IAutoMoviePartRef> = {
    saddle: A.ref("trunk", "saddle"),
    leftGroom: A.ref("trunk", "leftGroom"),
    rightGroom: A.ref("trunk", "rightGroom"),
    sternum: A.ref("trunk", "sternum"),
    haunches: A.ref("hindquarters", "haunches"),
    poll: A.ref("head", "poll"),
    headgear: A.ref("head", "headgear"),
    muzzle: A.ref("head", "muzzle"),
    leftForeHoof: A.ref("leftFore", "foot"),
    rightForeHoof: A.ref("rightFore", "foot"),
    leftHindHoof: A.ref("leftHind", "foot"),
    rightHindHoof: A.ref("rightHind", "foot"),
  };

  const symmetryPairs: [string, string][] = [
    ["leftForeHumerus", "rightForeHumerus"],
    ["leftForeRadius", "rightForeRadius"],
    ["leftForeCannon", "rightForeCannon"],
    ["leftForePastern", "rightForePastern"],
    ["leftHindFemur", "rightHindFemur"],
    ["leftHindTibia", "rightHindTibia"],
    ["leftHindCannon", "rightHindCannon"],
    ["leftHindPastern", "rightHindPastern"],
    ["leftForeHoof", "rightForeHoof"],
    ["leftHindHoof", "rightHindHoof"],
    ["leftGroom", "rightGroom"],
    ["leftLoadMount", "rightLoadMount"],
  ];

  if (input.ears !== undefined) {
    uses["ears"] = asPartUse(input.ears);
    joins["earsMount"] = A.fixed(A.ref("head", "earsMount"), A.ref("ears", "base"));
  }

  for (const hump of input.humps ?? []) {
    const humpR = scaled(hump.radiusShare, w);
    const humpAnchor = A.frame({
      in: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
      seat: partPort(
        [0, scaled(hump.riseShare ?? 0, w), scaled(-hump.behindShare, trunkLen)],
        "support",
        PART_FRAMES.IDENTITY,
      ),
    });
    const humpLeaf = A.leaf({
      element: {
        shape: { type: "sphere", radius: humpR },
        material,
        weight: { type: "allocated", share: 0.04 },
      },
      ports: {
        base: partPort([0, scaled(-0.5, humpR), 0], "base", PART_FRAMES.IDENTITY),
      },
    });
    const anchorKey: string = `${hump.key}Anchor`;
    uses[anchorKey] = A.use(humpAnchor);
    uses[hump.key] = A.use(humpLeaf);
    joins[`${hump.key}Place`] = A.fixed(A.ref("trunk", "saddleMount"), A.ref(anchorKey, "in"));
    joins[`${hump.key}Mount`] = A.fixed(A.ref(anchorKey, "seat"), A.ref(hump.key, "base"));
  }

  if (input.cranialPair !== undefined) {
    const pair = input.cranialPair;
    const makeBeam = (): IAutoMoviePartLeaf =>
      A.leaf({
        element: {
          shape: {
            type: "tube",
            stations: [
              { y: 0, outer: pair.radius, inner: 0 },
              { y: pair.length, outer: scaled(0.4, pair.radius), inner: 0 },
            ],
          },
          material: pair.kind === "antlers" ? "bone" : "horn",
          weight: { type: "allocated", share: 0.01 },
        },
        ports: {
          base: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
          tip: partPort([0, pair.length, 0], "support", PART_FRAMES.IDENTITY),
        },
      });
    uses["leftCranial"] = A.use(makeBeam());
    uses["rightCranial"] = A.use(makeBeam());
    joins["leftCranialMount"] = A.fixed(A.ref("head", "leftCrown"), A.ref("leftCranial", "base"));
    joins["rightCranialMount"] = A.fixed(A.ref("head", "rightCrown"), A.ref("rightCranial", "base"));
    ports["leftCranialTip"] = A.ref("leftCranial", "tip");
    ports["rightCranialTip"] = A.ref("rightCranial", "tip");
    symmetryPairs.push(["leftCranial", "rightCranial"]);

    if (pair.tines !== undefined && pair.tines > 0) {
      const tineLeaf = A.leaf({
        element: {
          shape: {
            type: "tube",
            stations: [
              { y: 0, outer: scaled(0.55, pair.radius), inner: 0 },
              { y: scaled(0.35, pair.length), outer: scaled(0.25, pair.radius), inner: 0 },
            ],
          },
          material: "bone",
          weight: { type: "allocated", share: 0.002 },
        },
        ports: {
          base: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
        },
      });
      const tineCopies = Array.from({ length: pair.tines }, (_, idx) => ({
        key: `tine-${idx + 1}`,
      }));
      const tineRail = A.frame({
        base: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
        ...Object.fromEntries(
          tineCopies.map(({ key }, idx) => [
            key,
            partPort(
              [0, scaled((idx + 1) / (pair.tines! + 1), pair.length), 0],
              "support",
              PART_FRAMES.Y_TO_POS_Z,
            ),
          ]),
        ),
      });
      const makeTineRack = (): IAutoMoviePartAssembly =>
        A.assemble({
          base: "rail",
          uses: {
            rail: A.use(tineRail),
            tines: A.repeat(A.use(tineLeaf), tineCopies),
          },
          joins: Object.fromEntries(
            tineCopies.map(({ key }) => [
              key,
              A.fixed(A.ref("rail", key), A.ref("tines", "base", key)),
            ]),
          ),
          ports: { base: A.ref("rail", "base") },
        });
      uses["leftTines"] = A.use(makeTineRack());
      uses["rightTines"] = A.use(makeTineRack());
      joins["leftTinesMount"] = A.fixed(A.ref("head", "leftCrown"), A.ref("leftTines", "base"));
      joins["rightTinesMount"] = A.fixed(A.ref("head", "rightCrown"), A.ref("rightTines", "base"));
    }
  }

  if (input.saddleAttachment !== undefined) {
    uses["saddleAttachment"] = asPartUse(input.saddleAttachment);
    joins["saddleAttachmentMount"] = A.fixed(
      A.ref("trunk", "saddleMount"),
      A.ref("saddleAttachment", "base"),
    );
  }
  if (input.headAttachment !== undefined) {
    uses["headAttachment"] = asPartUse(input.headAttachment);
    joins["headAttachmentMount"] = A.fixed(
      A.ref("head", "headgearMount"),
      A.ref("headAttachment", "base"),
    );
  }
  if (input.neckAttachment !== undefined) {
    uses["neckAttachment"] = asPartUse(input.neckAttachment);
    joins["neckAttachmentMount"] = A.fixed(
      A.ref("trunk", "hitchMount"),
      A.ref("neckAttachment", "base"),
    );
  }

  return A.assemble({
    base: "ground",
    uses,
    joins,
    ports,
    controls,
    sites,
    totalKg: input.massKg,
    rig: {
      symmetries: [declareMirrorSymmetry(symmetryPairs)],
    },
  });
}
