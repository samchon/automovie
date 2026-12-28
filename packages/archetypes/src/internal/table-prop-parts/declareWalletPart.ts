import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeWallet } from "../../models/props/equipment/AutoMovieArchetypeWallet";
import { MEASURE } from "../authored-measures/MEASURE";
import { pocketOutline } from "../device-parts/pocketOutline";
import { roundedOutline } from "../device-parts/roundedOutline";
import { cutPiece } from "../hand-prop-parts/cutPiece";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { followingJoint } from "../part-templates/followingJoint";
import { WALLET_COLORS } from "../wallet/WALLET_COLORS";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/** Density of lined leather with its thread, kg/m³. With it the reference wallet has its mass. */
const SEWN: number = 1028;

/** The names of a leaf's layers from its hide inward, its two mouths and its free edge. */
const LEAVES = [
  {
    layers: ["lowerLeaf", "billHem", "liner", "cardHem", "cardPocket"],
    mouths: ["billMouth", "cardMouth"],
    flap: "leftFlap",
  },
  {
    layers: ["upperLeaf", "upperHem", "upperLiner", "upperCardHem", "upperCardPocket"],
    mouths: ["upperBillMouth", "upperCardMouth"],
    flap: "rightFlap",
    on: "foldHinge",
  },
] as const;

/**
 * A bi-fold wallet lying shut on its lower leaf, its spine at `-X` and its mouths toward `+Z`.
 *
 * Each leaf is an outer hide and a liner with a bill compartment between them, and a card
 * pocket on the liner. The spine turns about its lower inner edge and the upper leaf about its
 * upper one, each by half of the opening, so that both hides and the spine end in one plane at
 * 180 degrees.
 */
export function declareWalletPart(
  params: AutoMovieArchetypeWallet.IPartParams,
  reference: Readonly<Record<AutoMovieArchetypeWallet.MainDimension, number>>,
): IAutoMoviePartAssembly {
  const { foldTravel, ...main } = reference;
  const { size, kg } = ownSizes(main, params, [
    params.leather,
    params.cardGap,
    params.seam,
    params.corner,
    params.pocketWidth,
    params.pocketHeight,
  ]);
  const { width, height, thickness } = size;
  const leather: Measure = params.leather ?? times(0.08, thickness);
  const cardGap: Measure = params.cardGap ?? times(0.05, thickness);
  const seam: Measure = params.seam ?? times(0.02, width);
  const corner: Measure = params.corner ?? times(0.05, height);
  const leafWidth: Measure = less(width, leather);
  const pocketWidth: Measure = params.pocketWidth ?? times(0.84, leafWidth);
  const pocketHeight: Measure = params.pocketHeight ?? times(0.6, height);
  const drop: Measure = times(-1, params.pocketDrop ?? times(0.1, height));
  const colors = { ...WALLET_COLORS, ...params.colors };
  // The two closed leaves share the thickness.
  const leaf: Measure = times(0.5, thickness);
  const billGap: Measure = less(leaf, plus(times(3, leather), cardGap));
  const edge: Measure = less(leaf, plus(leather, cardGap));
  const out: Measure = times(0.5, height);
  const hinge: Measure = less(leather, times(0.5, width));

  const board = (wide: Measure, high: Measure, round: Measure): Measure =>
    less(times(wide, high), times(4 - Math.PI, times(round, round)));
  const rim = (wide: Measure, high: Measure): Measure =>
    less(times(wide, high), times(less(wide, times(2, seam)), less(high, seam)));
  const [leafArea, pocketArea] = [
    board(leafWidth, height, corner),
    board(pocketWidth, pocketHeight, seam),
  ];
  const outline = roundedOutline<string>(leafWidth, height, corner);
  const layers = [
    { outline, area: leafArea, deep: leather, color: colors.hide, z: 0 },
    {
      outline: pocketOutline<string>(leafWidth, height, seam),
      area: rim(leafWidth, height),
      deep: billGap,
      color: colors.hem,
      z: 0,
    },
    { outline, area: leafArea, deep: leather, color: colors.liner, z: 0 },
    {
      outline: pocketOutline<string>(pocketWidth, pocketHeight, seam),
      area: rim(pocketWidth, pocketHeight),
      deep: cardGap,
      color: colors.hem,
      z: drop,
    },
    {
      outline: roundedOutline<string>(pocketWidth, pocketHeight, seam),
      area: pocketArea,
      deep: leather,
      color: colors.pocket,
      z: drop,
    },
  ] as const;
  const mouths = [
    { deep: billGap, below: leather, wide: leafWidth, z: out },
    {
      deep: cardGap,
      below: plus(times(2, leather), billGap),
      wide: pocketWidth,
      z: plus(drop, times(0.5, pocketHeight)),
    },
  ] as const;

  const pieces: Record<string, IObjectPart.IPiece> = {
    spineHide: boxPiece([leather, less(thickness, times(2, leather)), height], {
      matter: "leather",
      kgPerM3: SEWN,
      color: colors.spine,
      at: [plus(times(-0.5, width), times(0.5, leather)), leaf, 0],
      on: "spineTurn",
    }),
  };
  const sites: Record<string, IObjectPart.ISite> = {
    spine: bodyGrip([times(-0.5, width), leaf, 0], "z-x", height, leaf, {
      matter: "leather",
      on: "spineTurn",
    }),
  };
  for (const { layers: names, mouths: own, flap, ...rest } of LEAVES) {
    const carried = "on" in rest ? { on: rest.on } : {};
    /** A height in the lower leaf, or the same in the upper one that lies on it upside down. */
    const level = (y: Measure): Measure => ("on" in rest ? less(thickness, y) : y);
    let below: Measure = 0;
    layers.forEach((layer, index) => {
      pieces[names[index]!] = cutPiece(layer.outline, layer.deep, layer.area, {
        ...carried,
        matter: "leather",
        kgPerM3: SEWN,
        color: layer.color,
        at: [times(0.5, leather), level(plus(below, times(0.5, layer.deep))), layer.z],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
      });
      below = plus(below, layer.deep);
    });
    mouths.forEach((mouth, index) => {
      sites[own[index]!] = {
        ...carried,
        at: [times(0.5, leather), level(plus(mouth.below, times(0.5, mouth.deep))), mouth.z],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: {
          type: "rectangle",
          width: less(mouth.wide, times(2, seam)),
          depth: mouth.deep,
        },
      };
    });
    sites[flap] = bodyGrip(
      [times(0.5, width), level(times(0.5, edge)), 0],
      "z+x",
      height,
      times(0.5, edge),
      { ...carried, matter: "leather" },
    );
  }
  const opening: Measure = times(0.5, params.foldTravel ?? foldTravel);
  return declareObjectPart({
    kg,
    pieces,
    moves: {
      spineTurn: {
        type: "hinge",
        range: [0, opening],
        at: [hinge, leather, 0],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        drive: "follower",
      },
      foldHinge: {
        type: "hinge",
        range: [0, opening],
        at: [hinge, less(thickness, leather), 0],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        on: "spineTurn",
      },
    },
    sites,
    rig: { couplings: [followingJoint("spineTurn", "foldHinge", 1)] },
  });
}
