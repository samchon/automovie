import { AutoMovieGeometryMath } from "@automovie/geometry";
import {
  AutoMovieGeometryConicOperations,
  AutoMovieGeometryPrimitiveMeshingOperations,
  AutoMovieGeometryVector3,
  AutoMovieGeometryVectorsOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieFigureBone,
  IAutoMovieRingModule,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_JOINT_TABLE } from "../model/HUMAN_JOINT_TABLE";
import { CHEST_SHARE } from "./CHEST_SHARE";
import { HAND_DIGIT } from "./HAND_DIGIT";
import type { IFootAxes } from "./IFootAxes";
import type { ISection } from "./ISection";
import { NECK_PITCH_TANGENT } from "./NECK_PITCH_TANGENT";
import { RING_LEFT } from "./RING_LEFT";
import { SIDES } from "./SIDES";
import { TIP_BEVEL } from "./TIP_BEVEL";
import { WAIST_SHARE } from "./WAIST_SHARE";
import { hingeBevel } from "./hingeBevel";
import { lumbarSocket } from "./lumbarSocket";
import { section } from "./section";
import { vector } from "./vector";

const {
  addScaled,
  add: addVector3,
  cross: crossVector3,
  dot,
  length: lengthVector3,
  normalize,
  prepareLerp,
  scale,
  subtract,
} = AutoMovieGeometryVector3;
const { UP } = AutoMovieGeometryVectorsOperations;

/**
 * Build the rigid modules of a person in metres, with +X to the left, +Y up and +Z
 * ahead. A jaw tip may pitch the lower head ring. A measured heel and
 * hallux tip orient the foot and toe rings.
 *
 * With no selection, supply a complete parent-first bind. Modules follow
 * drawing order, then joint order for the remaining segments. The wrist
 * joins the hand and forearm at their smaller radius unless measured.
 *
 * Select a left or right hand by bone name to return only its palm. Supply
 * the wrist radius and the centres and radii of the hand and the proximal
 * index, middle, ring and little fingers. Selecting a distal finger or thumb
 * requires only that bone's centre, radius and tip.
 * Select a distal hallux with the same inputs and its foot's measured
 * heel. The heel-to-tip direction sets the horizontal section axis.
 *
 * Select `head` with head and neck. Supply crown and jaw tips to retain
 * the drawing's vault and pitched jaw.
 * Select `chest` with the chest, neck, head and both upper arms. Supply
 * measured chest breadth and depth in metres. The section lies at the
 * chest pivot height unless a separate height was measured.
 * Select `hips` with measured hip and spine sections and both upper legs.
 * Select an upper leg with its lower leg as the child at the knee.
 * Select a lower leg with its upper leg parent and foot child.
 * Select a foot to return the subtalar and midfoot bands in order. Supply
 * the ankle, heel and ball surveys, both bands' pivots and radii, all five
 * toe roots with radii and the endpoint of the distal hallux.
 *
 * @reference [three.js](https://github.com/mrdoob/three.js): the index of a cloned
 * skeleton and the cap of its cylinder
 * @throws Error for an unsupported selection, missing required bone or
 *   measurement, or a degenerate section frame.
 */
export function resolveRingModules(
  bones: readonly IAutoMovieFigureBone[],
  selected?: string,
  oppositeHipX?: number,
): IAutoMovieRingModule[] {
  // Index before binding, as three.js clones a skeleton. Display bones also include non-rig
  // joints. Keep the last named record and preserve declaration order for the first
  // eligible child and toe fan.
  type Bone = IAutoMovieFigureBone;
  const named: Map<string, Bone> = new Map();
  const children: Map<string, Bone[]> = new Map();
  const footSide = selected === "leftFoot"
    ? "left"
    : selected === "rightFoot"
      ? "right"
      : undefined;
  for (const bone of bones) {
    named.set(bone.bone, bone);
    if (selected !== undefined && (!footSide || !bone.bone.startsWith(footSide) ||
        !/(Hallux|Toe\d+)Proximal$/u.test(bone.bone))) continue;
    const parent: string | null = bone.parent;
    if (parent === null) continue;
    const siblings: Bone[] | undefined = children.get(parent);
    if (siblings === undefined) children.set(parent, [bone]);
    else siblings.push(bone);
  }
  function boneAt(name: string): IAutoMovieFigureBone {
    const bone: Bone | undefined = named.get(name);
    if (bone === undefined)
      throw new Error(`Missing ring module skeleton bone: ${name}`);
    if (bone.radius <= 0)
      throw new Error(`Expected a positive ring radius on ${name}`);
    return bone;
  }
  function at(
    bone: IAutoMovieFigureBone,
  ): IAutoMovieVector3 {
    return vector(bone.position);
  }
  function average(
    list: readonly IAutoMovieFigureBone[],
  ): IAutoMovieVector3 {
    if (list.length === 0)
      throw new Error("A ring module requires joint endpoints");
    let centre: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    for (const bone of list) centre = addVector3(centre, at(bone));
    return scale(centre, 1 / list.length);
  }
  const modules: IAutoMovieRingModule[] = [];
  const emitted: Set<string> = new Set();
  // A polygon closes by index, so it needs no repeated seam vertex.
  const directions: (readonly [number, number])[] = AutoMovieGeometryPrimitiveMeshingOperations.circleDirections(SIDES).slice(
    0,
    SIDES,
  );
  function add(
    bone: IAutoMovieFigureBone,
    sections: ISection[],
    axis: IAutoMovieVector3,
    breadth: IAutoMovieVector3 | null,
    pole: IAutoMovieVector3 | null,
    basePole?: IAutoMovieVector3,
  ): void {
    // A section frame: the plane's normal, the first in-plane axis across the
    // breadth axis (forward when none is given), the second along it. Every
    // section lies square to the module's axis unless it names its own normal.
    function frame(
      plane: IAutoMovieVector3,
    ): [IAutoMovieVector3, IAutoMovieVector3] {
      const normal: IAutoMovieVector3 = scale(plane, 1 / lengthVector3(plane));
      let u: IAutoMovieVector3 =
        breadth === null ? { x: 0, y: 0, z: 1 } : crossVector3(normal, breadth);
      u = subtract(
        u,
        scale(
          normal,
          dot(u, normal),
        ),
      );
      if (breadth === null && dot(u, u) < Number.EPSILON)
        u = subtract(
          { x: 0, y: 1, z: 0 },
          scale(normal, normal.y),
        );
      u = scale(
        u,
        1 / lengthVector3(u),
      );
      const cross: IAutoMovieVector3 = crossVector3(normal, u);
      return [u, scale(cross, 1 / lengthVector3(cross))];
    }
    const square: [IAutoMovieVector3, IAutoMovieVector3] = frame(axis);
    emitted.add(bone.bone);
    modules.push({
      bone: bone.bone,
      axis,
      breadth,
      pole,
      ...(basePole === undefined ? {} : { basePole }),
      rings: sections.map(
        ({
          normal,
          ...ring
        }: ISection): IAutoMovieRingModule.IRing => {
          const [u, v]: [IAutoMovieVector3, IAutoMovieVector3] =
            normal === undefined ? square : frame(normal);
          return {
            ...ring,
            points: directions.map(
              ([cos, sin]: readonly [number, number]): IAutoMovieVector3 =>
                addVector3(
                  ring.centre,
                  addVector3(
                    scale(u, cos * ring.depth),
                    scale(v, sin * ring.breadth),
                  ),
                ),
            ),
          };
        },
      ),
    });
  }

  const footAxes: IFootAxes = { left: undefined, right: undefined };
  function measuredAxis(
    heel: readonly [number, number, number], tip: readonly [number, number, number],
  ): IAutoMovieVector3 {
    const axis: IAutoMovieVector3 = {
      x: tip[0] - heel[0],
      y: 0,
      z: tip[2] - heel[2],
    };
    const length: number = lengthVector3(axis);
    // Own heel-to-tip vector length can overflow binary64.
    if (length <= 0 || length === Infinity)
      throw new Error("A polygon foot needs a horizontal heel-to-tip direction");
    return scale(axis, 1 / length);
  }
  if (
    selected !== undefined &&
    selected !== "chest" &&
    selected !== "head" &&
    selected !== "neck"
  ) {
    if (selected === "leftHand" || selected === "rightHand")
      palm(selected === "leftHand" ? "left" : "right");
    else if (selected === "hips") pelvis(boneAt("hips"), boneAt("spine"));
    else if (selected === "spine") {
      const spine: Bone = boneAt("spine");
      const chest: Bone = boneAt("chest");
      const left: Bone = boneAt("leftUpperArm");
      const right: Bone = boneAt("rightUpperArm");
      addLumbar(
        spine,
        trunk(spine, undefined),
        trunk(chest, undefined),
        section(
          average([left, right]),
          chest.radius,
          span(left, right, chest.radius),
        ),
      );
    } else if (selected === "leftUpperLeg" || selected === "rightUpperLeg" ||
        selected === "leftUpperArm" || selected === "rightUpperArm") {
      const proximal: Bone = boneAt(selected);
      const hinge: Bone = boneAt(selected.replace("Upper", "Lower"));
      if (proximal.tip !== null || hinge.parent !== selected)
        throw new Error(`Expected ${selected} to end at its ${selected.endsWith("Arm") ? "elbow" : "knee"}`);
      segment(proximal, hinge);
    } else if (selected === "leftLowerLeg" || selected === "rightLowerLeg") {
      const side = selected === "leftLowerLeg" ? "left" : "right";
      const shank: Bone = boneAt(selected);
      const ankle: Bone = boneAt(`${side}Foot`);
      if (
        shank.parent !== `${side}UpperLeg` ||
        shank.tip !== null ||
        ankle.parent !== selected
      )
        throw new Error(`Expected a thigh, shank and ankle for ${selected}`);
      segment(shank, ankle);
    } else if (selected === "leftLowerArm" || selected === "rightLowerArm") {
      const side = selected === "leftLowerArm" ? "left" : "right";
      const forearm: Bone = boneAt(selected);
      const wrist: Bone = boneAt(`${side}Hand`);
      if (
        forearm.parent !== `${side}UpperArm` ||
        forearm.tip !== null ||
        wrist.parent !== selected
      )
        throw new Error(`Expected an upper arm, forearm and wrist for ${selected}`);
      segment(forearm, wrist);
    } else if (footSide) {
      if (!boneAt(selected).heel || !boneAt(`${footSide}HalluxDistal`).tip)
        throw new Error(`Missing heel or hallux tip on ${selected}`);
      const roots = children.get(`${footSide}Midfoot`);
      for (const name of ["Hallux", "Toe2", "Toe3", "Toe4", "Toe5"])
        if (!roots?.includes(boneAt(`${footSide}${name}Proximal`)))
          throw new Error(`Missing metatarsal row for ${selected}`);
      treadBands(footSide);
    } else if (
      /^(left|right)(Thumb|Index|Middle|Ring|Little)Distal$/.test(selected)
    ) {
      const digit: Bone = boneAt(selected);
      if (digit.tip === null)
        throw new Error(`Missing fingertip on ${selected}`);
      segment(digit);
    } else if (
      selected === "leftHalluxDistal" ||
      selected === "rightHalluxDistal"
    ) {
      const side: "left" | "right" = selected === "leftHalluxDistal"
        ? "left"
        : "right";
      const heel = named.get(`${side}Foot`)?.heel;
      const toe = boneAt(selected);
      if (!heel || !toe.tip)
        throw new Error(`Missing heel or toe tip on ${selected}`);
      footAxes[side] = measuredAxis(heel, toe.tip);
      segment(toe);
    } else throw new Error(`Unsupported ring selection: ${selected}`);
    return modules;
  }

  // Shared horizontal boundaries keep the rest torso's adjoining modules
  // aligned.
  function span(left: Bone, right: Bone, floor: number): number {
    return Math.max(
      floor,
      Math.abs(left.position[0] - right.position[0]) / 2 +
        Math.max(left.radius, right.radius),
    );
  }
  function trunk(bone: Bone, defaultBreadth: number | undefined): ISection {
    const centre: IAutoMovieVector3 = at(bone);
    const site: IAutoMovieFigureBone.ISection | undefined =
      bone.section;
    if (site === undefined) {
      if (defaultBreadth === undefined)
        throw new Error(`Missing measured breadth and depth on ${bone.bone}`);
      return section(centre, bone.radius, defaultBreadth);
    }
    if (site.height !== undefined) centre.y = site.height;
    if (site.breadth <= 0 || site.depth <= 0)
      throw new Error(`Invalid trunk section on ${bone.bone}`);
    return { centre, depth: site.depth / 2, breadth: site.breadth / 2 };
  }
  const neck: Bone = boneAt("neck");
  const head: Bone = boneAt("head");
  const neckTop: number = neck.radius * 0.92;
  const lowerNeck: IAutoMovieVector3 = at(neck);
  const headCentre: IAutoMovieVector3 = at(head);
  // Vertebral centres lie behind the throat. Align the anterior surfaces
  // at the atlas's anterior tangent and share the lower section with chest.
  const throat: number = headCentre.z + neckTop;
  const neckBase: ISection = section(
    { ...lowerNeck, z: throat - neck.radius },
    neck.radius,
    neck.radius,
  );
  const neckRings: ISection[] = [
    neckBase,
    section({ ...headCentre, z: throat - neckTop }, neckTop, neckTop),
  ];
  if (selected === "head") {
    addHead();
    return modules;
  }
  if (selected === "neck") {
    addNeck();
    return modules;
  }
  function addHead(): void {
    // The neck and head stay on their own rigid pivots. The lower head ring
    // reaches the existing chin landmark and overlaps the neck behind the pivot;
    // it alone is pitched along that jaw line. The cranial rings stay square to
    // the upright head, so the brow, the eyes' front and the ears keep their
    // places and the face regions their anatomy.
    const crown: IAutoMovieVector3 =
      head.tip !== null
        ? vector(head.tip)
        : addVector3(at(head), {
            x: 0,
            y: 2 * head.radius,
            z: 0,
          });
    const jawTip: readonly [number, number, number] | null | undefined =
      named.get("jaw")?.tip;
    const behind: number = neckRings[1]!.centre.z - neckTop;
    let jawRing: ISection = neckRings[1]!;
    if (
      jawTip !== null &&
      jawTip !== undefined &&
      jawTip[2] > headCentre.z &&
      jawTip[1] < headCentre.y
    ) {
      const backY: number = headCentre.y - neckTop * NECK_PITCH_TANGENT;
      const slope: number = (jawTip[1] - backY) / (jawTip[2] - behind);
      const frameScale: number = AutoMovieGeometryMath.hypot(1, slope);
      jawRing = {
        centre: {
          x: headCentre.x,
          y: (backY + jawTip[1]) / 2,
          z: (behind + jawTip[2]) / 2,
        },
        depth: ((jawTip[2] - behind) / 2) * frameScale,
        breadth: neckTop,
        normal: { x: 0, y: 1, z: -slope },
      };
    }
    const crownAt: (ratio: number) => IAutoMovieVector3 =
      prepareLerp(headCentre, crown);
    // The vault's own calipers give the share of its breadth in its length. A
    // head without them takes the mean of FaceBase 3D Facial Norms, age 23,
    // European Caucasian combined group: 148.12 mm maximum width over 191.36 mm
    // maximum length, rounded to 0.77 (Weinberg et al., doi:10.1597/15-199,
    // CDC tables 39061/DS2 pp. 3, 19).
    // Both measurements are skull maxima. That the brow is their section, that
    // it stands at 0.35 of the way from the joint to the crown and the upper
    // band at 0.75 are ESTIMATES without a source. The section keeps the girth of the
    // head, and its front stands where that of a section 0.92 of the head's radius
    // broad does, an ESTIMATE too.
    const vault: IAutoMovieFigureBone.ISection | undefined =
      head.section;
    if (vault !== undefined && (vault.breadth <= 0 || vault.depth <= 0))
      throw new Error(`Invalid vault section on ${head.bone}`);
    const cranialBreadthRatio: number =
      vault === undefined ? 0.77 : vault.breadth / vault.depth;
    const depth: number =
      (2 * Math.PI * head.radius) /
      AutoMovieGeometryConicOperations.ellipsePerimeterRamanujan1(1, cranialBreadthRatio);
    const brow: IAutoMovieVector3 = crownAt(0.35);
    brow.z += section(brow, head.radius, 0.92 * head.radius).depth - depth;
    const band: number = (0.75 - 0.35) / (1 - 0.35);
    const topBand: IAutoMovieVector3 = prepareLerp(brow, crown)(band);
    const topScale: number = Math.sqrt(1 - band * band);
    add(
      head,
      [
        jawRing,
        { centre: brow, depth, breadth: depth * cranialBreadthRatio },
        {
          centre: topBand,
          depth: depth * topScale,
          breadth: depth * topScale * cranialBreadthRatio,
        },
      ],
      UP,
      null,
      crown,
    );
  }

  const lowerTrunk: [Bone, Bone] | undefined =
    selected === "chest" ? undefined : [boneAt("hips"), boneAt("spine")];
  const chest: Bone = boneAt("chest");
  const leftArm: Bone = boneAt("leftUpperArm");
  const rightArm: Bone = boneAt("rightUpperArm");
  const shoulderBreadth: number = span(leftArm, rightArm, chest.radius);
  const shoulderCentre: IAutoMovieVector3 = average([leftArm, rightArm]);
  const chestRing: ISection = trunk(
    chest,
    selected === "chest"
      ? undefined
      : Math.max(chest.radius, CHEST_SHARE * shoulderBreadth),
  );
  const shoulderRing: ISection = section(
    shoulderCentre,
    chest.radius,
    shoulderBreadth,
  );
  function addChest(pelvisTopY?: number): void {
    // The midpoint of a quarter-ellipse keeps the shoulder cap on the broad
    // side of the neck-to-shoulder chord.
    const trapezius: ISection = {
      centre: prepareLerp(shoulderCentre, neckBase.centre)(0.5),
      depth: (shoulderRing.depth + neckBase.depth) / 2,
      breadth: neckBase.breadth + (shoulderBreadth - neckBase.breadth) * Math.sqrt(0.75),
    };
    // Close the ribs on the inferior pole of the joint ellipsoid, bounded within half the
    // remaining lumbar span above the pelvis bevel so the non-adjacent hips and chest
    // closures never interpenetrate upright. As in the cap of three.js' cylinder, one
    // triangle per edge tapers to zero radius.
    const clearance: number | undefined =
      pelvisTopY === undefined ? undefined : chestRing.centre.y - pelvisTopY;
    const baseDrop: number =
      clearance === undefined
        ? chestRing.depth
        : clearance > 0
          ? Math.min(chestRing.depth, 0.5 * clearance)
          : 0;
    add(
      chest,
      [chestRing, shoulderRing, trapezius, neckBase],
      UP,
      null,
      null,
      baseDrop > 0 ? addScaled(chestRing.centre, UP, -baseDrop) : undefined,
    );
  }
  if (lowerTrunk === undefined) {
    addChest();
    return modules;
  }

  const [hips, spine]: [Bone, Bone] = lowerTrunk;
  const { lumbarRing, topY: pelvisTopY } = pelvis(
    hips,
    spine,
    shoulderBreadth,
    chestRing.centre.y,
  );
  addLumbar(spine, lumbarRing, chestRing, shoulderRing);

  function addLumbar(
    carrier: Bone,
    waist: ISection,
    ribs: ISection,
    shoulders: ISection,
  ): void {
    // Duplicating the rib cage on the lumbar carrier exposes its upper
    // facets when the chest twists.
    const socket: ISection = lumbarSocket(waist, ribs, shoulders);
    add(
      carrier,
      [
        waist,
        socket,
        hingeBevel(socket.centre, UP, socket.depth, 1, socket.breadth),
      ],
      UP,
      null,
      null,
    );
  }

  addHead();
  addChest(pelvisTopY);
  addNeck();
  function addNeck(): void {
    // The throat lies in front of the cervical pivot. Continue its own
    // section into the chest so extension does not lift the throat clear.
    add(
      neck,
      [hingeBevel(neckBase.centre, UP, neck.radius, -1), ...neckRings],
      UP,
      null,
      null,
    );
  }

  function pelvis(
    hips: Bone,
    spine: Bone,
    shoulders?: number,
    chestHeight?: number,
  ): { lumbarRing: ISection; topY: number } {
    const leftThigh: Bone = boneAt("leftUpperLeg");
    const rightThigh: Bone = boneAt("rightUpperLeg");
    const hipRing: ISection = trunk(
      hips,
      shoulders === undefined
        ? undefined
        : span(leftThigh, rightThigh, hips.radius),
    );
    const lumbarRing: ISection = trunk(
      spine,
      shoulders === undefined
        ? undefined
        : Math.max(spine.radius, WAIST_SHARE * shoulders),
    );
    const pelvisBottom: IAutoMovieVector3 = at(hips);
    const thighRadius: number = Math.min(leftThigh.radius, rightThigh.radius);
    pelvisBottom.y -= thighRadius;
    if (chestHeight === undefined) {
      if (
        pelvisBottom.y >= hipRing.centre.y ||
        hipRing.centre.y >= lumbarRing.centre.y
      )
        throw new Error("Expected ordered lower cap, hips and waist sections");
    } else if (spine.section?.height !== undefined &&
      (hipRing.centre.y >= lumbarRing.centre.y ||
        lumbarRing.centre.y >= chestHeight))
      throw new Error("The natural waist must lie between pelvis and chest");
    // Narrow to the medial thigh borders at the crotch. Where the two tubes
    // touch, keep the central section inside their shared proximal width.
    const crotch: number =
      Math.abs(leftThigh.position[0] - rightThigh.position[0]) / 2 -
      thighRadius;
    // Shared flat caps separate as soon as their carriers pitch. Extend
    // the lower module into the upper one on the joint ellipsoid, keeping
    // the waist overlap on the pelvis clear of the flexing thigh and
    // strictly below the chest ring so the chest closure keeps clearance.
    const lumbarSpan: number | undefined =
      chestHeight === undefined ? undefined : chestHeight - lumbarRing.centre.y;
    const nominalRise: number = lumbarRing.depth * Math.SQRT1_2;
    let waistBevel: ISection;
    if (
      lumbarSpan !== undefined &&
      lumbarSpan > 0 &&
      nominalRise > 0.75 * lumbarSpan
    ) {
      const rise: number = 0.75 * lumbarSpan;
      const ratio: number = rise / lumbarRing.depth;
      const latitude: number = Math.sqrt(Math.max(0, 1 - ratio * ratio));
      waistBevel = {
        centre: addScaled(lumbarRing.centre, UP, rise),
        depth: lumbarRing.depth * latitude,
        breadth: lumbarRing.breadth * latitude,
      };
    } else {
      waistBevel = hingeBevel(
        lumbarRing.centre,
        UP,
        lumbarRing.depth,
        1,
        lumbarRing.breadth,
      );
    }
    add(
      hips,
      [
        {
          centre: pelvisBottom,
          depth: Math.min(hipRing.depth, thighRadius),
          breadth: crotch > 0 ? crotch : thighRadius / 2,
        },
        hipRing,
        lumbarRing,
        waistBevel,
      ],
      UP,
      null,
      null,
    );
    return { lumbarRing, topY: waistBevel.centre.y };
  }

  function palm(side: "left" | "right"): void {
    const hand: Bone = boneAt(`${side}Hand`);
    const measured: number | undefined = hand.wristRadius;
    if (selected !== undefined && measured === undefined)
      throw new Error(`Missing wrist radius on ${hand.bone}`);
    const wrist: number =
      measured ?? Math.min(hand.radius, boneAt(`${side}LowerArm`).radius);
    if (wrist <= 0) throw new Error(`Invalid wrist radius on ${hand.bone}`);
    const roots: Bone[] = [
      "Index",
      "Middle",
      "Ring",
      "Little",
    ].map((digit: string): Bone => boneAt(`${side}${digit}Proximal`));
    // The palm's axis aims at the mean of the finger roots and its end
    // section sits at the farthest root along that axis, so every finger
    // starts on or inside the palm and no knuckle is left bare beyond it.
    const wristCentre: IAutoMovieVector3 = at(hand);
    const mean: IAutoMovieVector3 = average(roots);
    const toward: IAutoMovieVector3 = subtract(mean, wristCentre);
    const reach: number = lengthVector3(toward);
    if (reach <= 0)
      throw new Error(
        `The palm of ${hand.bone} has no length to its fingers`,
      );
    const palmDirection: IAutoMovieVector3 = scale(toward, 1 / reach);
    const across: IAutoMovieVector3 = subtract(at(roots[0]!), at(roots[3]!));
    // Project onto the palm plane before measuring the row. Each finger contributes its
    // radius to both support limits independently of its forward reach.
    if (lengthVector3(crossVector3(across, toward)) <= 0)
      throw new Error(`The finger roots of ${hand.bone} have no transverse span`);
    const row: IAutoMovieVector3 = normalize(
      addScaled(across, palmDirection, -dot(across, palmDirection)),
    );
    let farthest: number = 0;
    let low: number = Infinity;
    let high: number = -Infinity;
    for (const root of roots) {
      const offset: IAutoMovieVector3 = subtract(at(root), wristCentre);
      const lateral: number = dot(offset, row);
      farthest = Math.max(farthest, dot(offset, palmDirection));
      low = Math.min(low, lateral - root.radius);
      high = Math.max(high, lateral + root.radius);
    }
    const knuckles: IAutoMovieVector3 = addScaled(
      addScaled(wristCentre, palmDirection, farthest),
      row,
      (low + high) / 2,
    );
    const width: number = (high - low) / 2;
    add(
      hand,
      [
        hingeBevel(wristCentre, palmDirection, wrist, -1),
        section(wristCentre, wrist, wrist),
        section(knuckles, hand.radius, Math.max(width, hand.radius)),
      ],
      palmDirection,
      across,
      null,
    );
  }

  for (const side of ["left", "right"] as const) {
    palm(side);
    treadBands(side);
  }
  function treadBands(side: "left" | "right"): void {
    const subtalar: IAutoMovieFigureBone = boneAt(
      `${side}Subtalar`,
    );
    const midfoot: IAutoMovieFigureBone = boneAt(
      `${side}Midfoot`,
    );
    const toes: Bone[] = children.get(midfoot.bone) ?? [];
    const toeCentre: IAutoMovieVector3 = average(toes);
    const foot: Bone | undefined = named.get(`${side}Foot`);
    const tip: readonly [number, number, number] | null | undefined = named.get(
      `${side}HalluxDistal`,
    )?.tip;
    const heel: IAutoMovieVector3 = at(subtalar);
    let lateral: IAutoMovieVector3 = RING_LEFT;
    let footAxis: IAutoMovieVector3;
    // Without a measured heel the ankle's girth stands for its breadth.
    let heelHalf: number = subtalar.radius;
    // A measured heel lies on the floor the sole stands on.
    let floor: number | null = null;
    if (foot?.heel !== undefined && tip !== null && tip !== undefined) {
      const rear: IAutoMovieVector3 = vector(foot.heel);
      footAxis = measuredAxis(foot.heel, tip);
      footAxes[side] = footAxis;
      lateral = crossVector3(UP, footAxis);
      if (
        foot.heelMiddle === undefined ||
        foot.heelBreadth === undefined ||
        foot.heelBreadth <= 0
      )
        throw new Error(`A polygon heel needs its middle and breadth: ${foot.bone}`);
      heelHalf = foot.heelBreadth / 2;
      floor = rear.y;
      // The heel section stands on the heel's rear plane, centred across the
      // heel's own breadth rather than under the ankle.
      const offset: IAutoMovieVector3 = subtract(vector(foot.heelMiddle), heel);
      const retreat: number = dot(subtract(rear, heel), footAxis);
      const aside: number = dot(offset, lateral);
      heel.x += footAxis.x * retreat + lateral.x * aside;
      heel.z += footAxis.z * retreat + lateral.z * aside;
    } else {
      // With no measured outline the bind frame gives the left as +X and
      // the front as +Z. A skewed toe row must not turn either section axis.
      footAxis = crossVector3(lateral, UP);
    }
    // The toe roots and their girths span the metatarsal heads across the
    // foot. A fanned row is not symmetric about its mean root or about the
    // midfoot joint, so the forefoot sections centre on the span itself and
    // reach its two borders, no farther.
    let inner: number = Infinity;
    let outer: number = -Infinity;
    let toeReach: number = subtalar.radius;
    const midfootCentre: IAutoMovieVector3 = at(midfoot);
    let forward: number = 0;
    for (const toe of toes) {
      const offset: IAutoMovieVector3 = subtract(at(toe), toeCentre);
      const across: number = dot(offset, lateral);
      forward = Math.max(forward, dot(offset, footAxis));
      inner = Math.min(inner, across - toe.radius);
      outer = Math.max(outer, across + toe.radius);
      toeReach = Math.max(toeReach, Math.abs(across) + toe.radius);
    }
    // A measured ball spans the foot's breadth across the metatarsal heads,
    // which the toe roots, being joint centres inside the skin, fall short of.
    if (floor !== null) {
      if (
        foot!.ballMiddle === undefined ||
        foot!.ballBreadth === undefined ||
        foot!.ballBreadth <= 0
      )
        throw new Error(`A polygon ball needs its middle and breadth: ${foot!.bone}`);
      const across: number = dot(
        subtract(vector(foot!.ballMiddle), toeCentre),
        lateral,
      );
      inner = across - foot!.ballBreadth / 2;
      outer = across + foot!.ballBreadth / 2;
    }
    const footWidth: number = Math.max(subtalar.radius, (outer - inner) / 2);
    const middle: number = (outer + inner) / 2;
    // The forefoot's plantar depth stays the girth's over the farther toe
    // root's reach, so the sole keeps the plane the stance and contact laws
    // stand it on.
    const depth: number = (midfoot.radius * midfoot.radius) / toeReach;
    function centred(point: IAutoMovieVector3): IAutoMovieVector3 {
      return addVector3(
        point,
        scale(
          lateral,
          dot(
            subtract(toeCentre, point),
            lateral,
          ) + middle,
        ),
      );
    }
    // As at the knuckles, the cap must reach the foremost root.
    const forefoot: IAutoMovieVector3 = addScaled(
      centred(toeCentre),
      footAxis,
      forward,
    );
    // Heel and ball sockets share one plantar plane: the measured heel's
    // floor, else the lowest of the sections' girth depths. Extend each
    // section to that plane while keeping its dorsal edge and width.
    const sole: number = floor ?? Math.min(
      heel.y - subtalar.radius,
      midfootCentre.y - depth,
      forefoot.y - depth,
    );
    function planted(
      centre: IAutoMovieVector3,
      halfHeight: number,
      breadth: number,
    ): ISection {
      const halfDepth: number = (centre.y + halfHeight - sole) / 2;
      return {
        centre: { ...centre, y: sole + halfDepth },
        depth: halfDepth,
        breadth,
      };
    }
    // The midfoot's section lies on the outline from the heel to the ball.
    const reach: IAutoMovieVector3 = subtract(forefoot, heel);
    const share: number =
      dot(subtract(midfootCentre, heel), footAxis) / dot(reach, footAxis);
    const outline: IAutoMovieVector3 = addScaled(heel, reach, share);
    const tread: ISection = planted(
      { ...outline, y: midfootCentre.y },
      depth,
      heelHalf + share * (footWidth - heelHalf),
    );
    add(
      subtalar,
      [planted(heel, subtalar.radius, heelHalf), tread],
      footAxis,
      lateral,
      null,
    );
    add(
      midfoot,
      [tread, planted(forefoot, depth, footWidth)],
      footAxis,
      lateral,
      null,
    );
  }

  // Each remaining segment once. Scapula and foot joints are coincident
  // driving pivots whose descendants carry the form.
  for (const bone of bones) {
    if (
      emitted.has(bone.bone) ||
      /(?:Shoulder|Scapula|Foot|Eye)$/.test(bone.bone) ||
      bone.bone === "jaw" ||
      bone.bone === "atlas"
    )
      continue;
    segment(bone);
  }
  return modules;

  function segment(bone: Bone, knee?: Bone): void {
    const next: Bone | undefined = bone.tip === null
      ? (knee ?? children.get(bone.bone)?.find(
          (child: Bone): boolean =>
            child.bone !== "jaw" && !child.bone.endsWith("Eye"),
        ))
      : undefined;
    const end: readonly [number, number, number] | undefined =
      bone.tip ?? next?.position;
    if (end === undefined) return;
    const start: IAutoMovieVector3 = at(bone);
    const finish: IAutoMovieVector3 = vector(end);
    const axis: IAutoMovieVector3 = subtract(finish, start);
    const length: number = lengthVector3(axis);
    if (length <= 0) {
      if (selected !== undefined)
        throw new Error(`The endpoint of ${bone.bone} must differ from its joint`);
      return;
    }
    const distal: number =
      bone.tip === null
        ? (next?.wristRadius ?? Math.min(bone.radius, next?.radius ?? bone.radius))
        : bone.radius * TIP_BEVEL;
    const toe: RegExpExecArray | null =
      /^(left|right)(?:Hallux|Toe[2-5])/.exec(bone.bone);
    const outlineAxis: IAutoMovieVector3 | undefined =
      toe === null ? undefined : footAxes[toe[1] as "left" | "right"];
    // A hand phalanx collides as the capsule of its girth radius from its
    // joint, whose cap ends at its tip (the profile's capsule phalanges); its
    // other rings lie within that capsule, and a leaf's bevelled end ring is
    // set back from the tip until it does too: the cap's centre lies
    // c = min(r, span) behind the tip, so a ring of radius rho at depth s
    // behind the tip lies on the cap when (c - s)^2 + rho^2 = r^2.
    const setBack: number =
      bone.tip !== null && HAND_DIGIT.test(bone.bone)
        ? Math.max(
            0,
            Math.min(bone.radius, length) -
              Math.sqrt(bone.radius * bone.radius - distal * distal),
          )
        : 0;
    const lineAt: (ratio: number) => IAutoMovieVector3 =
      prepareLerp(start, finish);
    const last: IAutoMovieVector3 =
      setBack === 0 ? finish : lineAt(1 - setBack / length);
    const limb: string = bone.bone.replace(/^(?:left|right)/u, "");
    const lowerArm: boolean = limb === "LowerArm";
    const lowerLeg: boolean = limb === "LowerLeg";
    const upperArm: boolean = limb === "UpperArm";
    const upperLeg: boolean = limb === "UpperLeg";
    const startIsHinge: boolean = lowerArm || lowerLeg;
    const endIsHinge: boolean = upperArm || upperLeg || lowerArm;
    const proximal: number = startIsHinge
      ? Math.min(bone.radius, boneAt(bone.parent!).radius)
      : bone.radius;
    // Keep proximal thigh sections strictly on their own side of the sagittal
    // midline between the two hip joints so the left and right upper legs do
    // not interpenetrate in upright stance or narrow-stance walking without
    // disabling genuine thigh-crossing collision checks.
    const oppositeThigh: Bone | undefined = upperLeg
      ? named.get(HUMAN_JOINT_TABLE.get(bone.bone)?.mirror ?? "")
      : undefined;
    const otherX = oppositeThigh?.position[0] ?? oppositeHipX;
    const halfHipSpan: number | undefined =
      otherX === undefined
        ? undefined
        : Math.abs(bone.position[0] - otherX) / 2;
    const proximalBreadth: number =
      halfHipSpan !== undefined && halfHipSpan > 0
        ? Math.min(proximal, 0.85 * halfHipSpan)
        : proximal;
    // ESTIMATE: the forearm's greatest girth lies around 0.18 to 0.22 of the way
    // from the elbow to the wrist on reference adult bodies (mean 0.20). Calf at
    // the mean of ANSUR 1988 men's and women's axial sites measured down from the
    // knee: 0.346 and 0.359.
    const middleShare: number = lowerArm ? 0.2 : lowerLeg ? 0.3525 : 0.5;
    // A short distal phalanx can already be inside the rounded cap at
    // its middle. A span shorter than the radius has a spherical capsule.
    const beyond = bone.tip !== null && HAND_DIGIT.test(bone.bone)
      ? Math.max(0, length * middleShare - Math.max(0, length - bone.radius))
      : 0;
    const middleRadius: number = beyond > 0
      ? Math.sqrt((bone.radius - beyond) * (bone.radius + beyond))
      : upperArm || upperLeg ? (bone.radius + distal) / 2 : bone.radius;
    const middleBreadth: number = upperLeg
      ? (proximalBreadth + distal) / 2
      : middleRadius;
    const sections: ISection[] = [
      { centre: start, depth: proximal, breadth: proximalBreadth },
      {
        centre: lineAt(middleShare),
        depth: middleRadius,
        breadth: middleBreadth,
      },
      section(last, distal, distal),
    ];
    if (startIsHinge || endIsHinge) {
      const unitAxis: IAutoMovieVector3 = scale(axis, 1 / length);
      if (startIsHinge)
        sections.unshift(hingeBevel(start, unitAxis, proximal, -1));
      if (endIsHinge) sections.push(hingeBevel(last, unitAxis, distal, 1));
    }
    add(
      bone,
      sections,
      outlineAxis ?? axis,
      outlineAxis === undefined ? null : crossVector3(UP, outlineAxis),
      null,
    );
  }
}
