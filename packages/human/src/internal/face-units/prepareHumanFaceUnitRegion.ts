import type {
  AutoMovieSkinJoint,
  IAutoMovieHumanFaceLandmarks,
} from "@automovie/interface";

import type { IHumanBodyTemplateFit } from "../body-weights/IHumanBodyTemplateFit";
import { fitHumanBodyTemplate } from "../body-weights/fitHumanBodyTemplate";
import { humanBodyTemplateNormals } from "../body-weights/humanBodyTemplateNormals";
import { HUMAN_MOUTH_LINING_OWNERS } from "../skin-rig/HUMAN_MOUTH_LINING_OWNERS";
import type { IHumanSkinSubStageProfile } from "../skin-rig/IHumanSkinSubStageProfile";
import type { IHumanThinPlateSpline } from "../thin-plate-spline/IHumanThinPlateSpline";
import { prepareHumanThinPlateSpline } from "../thin-plate-spline/prepareHumanThinPlateSpline";
import { HUMAN_FACE_UNITS_HM08 } from "./HUMAN_FACE_UNITS_HM08";
import type { IHumanFaceUnits } from "./IHumanFaceUnits";
import type { IHumanFaceUnitsBinding } from "./IHumanFaceUnitsBinding";
import type { IHumanFaceUnitsRegion } from "./IHumanFaceUnitsRegion";
import type { IHumanFaceUnitsSubdivision } from "./IHumanFaceUnitsSubdivision";
import { bindHumanFaceUnits } from "./bindHumanFaceUnits";
import { decodeHumanFaceUnits } from "./decodeHumanFaceUnits";
import { spreadHumanRimSides } from "./spreadHumanRimSides";
import { subdivideHumanFaceUnits } from "./subdivideHumanFaceUnits";

/**
 * Register HM08's face region onto a prepared skin's face and bind the face's
 * vertices to it (#5089), as MPFB2 binds a proxy to the base mesh before it
 * carries weights (`interpolate_weights`) and shape keys
 * (`interpolate_targets`) through the binding: a thin-plate spline carries
 * HM08's landmarks onto the face's, the warped region is laid on the face's
 * surface (`fitHumanBodyTemplate`) and subdivided, and each face vertex binds
 * to it.
 *
 * The face vertices are those any joint of the head's subtree weighs and every
 * other within the warped region's bounds: the region's outer ring stays still
 * in every target, so a carried shift fades to zero there rather than stopping
 * where the head's weights end. The lining, by its surface owner, follows its
 * lips' rims instead (`followHumanMouthRims`). Beside the slit, in Farkas'
 * lips from the subnasale's height to the sublabiale's, between the cheilia
 * and in front of the tragia, a vertex names its lip: a rim vertex by the
 * lining it starts (`readHumanMouthRimSides`), another by its nearest rim along
 * the skin (`spreadHumanRimSides`), or on a skin without rims by the side of the
 * contact line it lies on. Beside an eye,
 * within the farther canthus's distance of its globe centre, a vertex
 * names its lid by the side it lies on of the plane through the canthi
 * and the globe centre.
 *
 * References: MakeHuman community, MPFB2 d9648f3,
 * `src/mpfb/services/clothesservice.py` and `faceservice.py` (GPL-3, read as
 * an algorithm only).
 *
 * @param input The skin, its weights, the fitted slit, the side of each
 *   rim vertex, each vertex's first coincident copy and the face's landmarks.
 * @returns The region bound to the face.
 */
export function prepareHumanFaceUnitRegion(input: {
  positions: ArrayLike<number>;
  normals: ArrayLike<number>;
  indices: ArrayLike<number>;
  coordinates: ArrayLike<number>;
  owners: readonly string[];
  palette: readonly AutoMovieSkinJoint[];
  boneIndices: ArrayLike<number>;
  weights: ArrayLike<number>;
  rimSides: Int8Array;
  coincident: ArrayLike<number>;
  lipContact: (z: number) => number;
  landmarks: IAutoMovieHumanFaceLandmarks;
  onSubStage?: (entry: IHumanSkinSubStageProfile) => void;
}): IHumanFaceUnitsRegion {
  const onSubStage: ((entry: IHumanSkinSubStageProfile) => void) | undefined =
    input.onSubStage;
  const tWarp: number = onSubStage === undefined ? 0 : performance.now();
  const units: IHumanFaceUnits = decodeHumanFaceUnits(HUMAN_FACE_UNITS_HM08);
  const metres = (p: readonly number[], side: 1 | -1): number[] => [
    p[0]! / 1000,
    p[1]! / 1000,
    (side * p[2]!) / 1000,
  ];
  const l: IAutoMovieHumanFaceLandmarks = input.landmarks;
  function registerEye(
    eye: NonNullable<IAutoMovieHumanFaceLandmarks["leftEye"]>,
    side: 1 | -1,
  ) {
    const { globe, endocanthion, exocanthion } = eye;
    const distance = (corner: typeof globe): number =>
      Math.hypot(
        corner[0] - globe[0],
        corner[1] - globe[1],
        corner[2] - globe[2],
      );
    return {
      globe: metres(globe, side),
      en: metres(endocanthion, side),
      ex: metres(exocanthion, side),
      orbit: Math.max(distance(endocanthion), distance(exocanthion)) / 1000,
    };
  }
  const right = registerEye(l, 1);
  const left = l.leftEye === undefined
    ? registerEye(l, -1)
    : registerEye(l.leftEye, 1);
  const pairs: [string, number[]][] = [
    ["nasion", metres(l.nasion, 1)],
    ["pronasale", metres(l.pronasale, 1)],
    ["subnasale", metres(l.subnasale, 1)],
    ["stomion", metres(l.stomion, 1)],
    ["labraleInferius", metres(l.labraleInferius, 1)],
    ["sublabiale", metres(l.sublabiale, 1)],
    ["pogonion", metres(l.pogonion, 1)],
    ["menton", metres(l.menton, 1)],
    ["rightGlobe", right.globe],
    ["leftGlobe", left.globe],
    ["rightEndocanthion", right.en],
    ["leftEndocanthion", left.en],
    ["rightExocanthion", right.ex],
    ["leftExocanthion", left.ex],
    ["rightCheilion", metres(l.cheilion, 1)],
    ["leftCheilion", metres(l.cheilion, -1)],
    ["rightTragion", metres(l.tragion, 1)],
    ["leftTragion", metres(l.tragion, -1)],
  ];
  const spline: IHumanThinPlateSpline = prepareHumanThinPlateSpline(
    pairs.map(([name]): readonly number[] => {
      const point: readonly number[] | undefined = units.landmarks.get(name);
      if (point === undefined) throw new Error(`HM08 has no landmark ${name}`);
      return point;
    }),
    pairs.map(([, point]): number[] => point),
  );
  const warped: Float64Array = new Float64Array(3 * units.vertexCount);
  const src: number[] = [0, 0, 0];
  const image: number[] = [0, 0, 0];
  let lo0: number = Infinity;
  let lo1: number = Infinity;
  let lo2: number = Infinity;
  let hi0: number = -Infinity;
  let hi1: number = -Infinity;
  let hi2: number = -Infinity;
  for (let v: number = 0; v < units.vertexCount; ++v) {
    const off: number = 3 * v;
    src[0] = units.positions[off]!;
    src[1] = units.positions[off + 1]!;
    src[2] = units.positions[off + 2]!;
    spline.map(src, image);
    const wx: number = image[0]!;
    const wy: number = image[1]!;
    const wz: number = image[2]!;
    warped[off] = wx;
    warped[off + 1] = wy;
    warped[off + 2] = wz;
    if (wx < lo0) lo0 = wx;
    if (wx > hi0) hi0 = wx;
    if (wy < lo1) lo1 = wy;
    if (wy > hi1) hi1 = wy;
    if (wz < lo2) lo2 = wz;
    if (wz > hi2) hi2 = wz;
  }

  // The face's vertices and their binding classes.
  const subtreeMask: Uint8Array = new Uint8Array(input.palette.length);
  for (const joint of ["head", "jaw", "leftEye", "rightEye"] as const) {
    const index: number = input.palette.indexOf(joint);
    if (index !== -1) subtreeMask[index] = 1;
  }
  const ownerLining: Uint8Array = new Uint8Array(input.owners.length);
  for (let o: number = 0; o < input.owners.length; ++o)
    if (HUMAN_MOUTH_LINING_OWNERS.has(input.owners[o]!)) ownerLining[o] = 1;
  const lidPlane = (eye: ReturnType<typeof registerEye>): number[] => {
    const { en, ex, globe } = eye;
    const ax: number = ex[0]! - en[0]!;
    const ay: number = ex[1]! - en[1]!;
    const az: number = ex[2]! - en[2]!;
    const bx: number = globe[0]! - en[0]!;
    const by: number = globe[1]! - en[1]!;
    const bz: number = globe[2]! - en[2]!;
    const nx: number = ay * bz - az * by;
    const ny: number = az * bx - ax * bz;
    const nz: number = ax * by - ay * bx;
    const up: number = ny < 0 ? -1 : 1;
    return [
      up * nx,
      up * ny,
      up * nz,
      -up * (nx * en[0]! + ny * en[1]! + nz * en[2]!),
    ];
  };
  const planePos: number[] = lidPlane(right);
  const planeNeg: number[] = lidPlane(left);
  const tragionX: number = l.tragion[0]! / 1000;
  const cheilionZ: number = l.cheilion[2]! / 1000;
  const sublabialeY: number = l.sublabiale[1]! / 1000;
  const subnasaleY: number = l.subnasale[1]! / 1000;
  const vertexCount: number = input.positions.length / 3;
  const verticesBuf: Int32Array = new Int32Array(vertexCount);
  const classesBuf: Uint8Array = new Uint8Array(vertexCount);
  let faceCount: number = 0;
  const lining: number[] = [];
  const rims: number[] = [];
  const stride: number =
    vertexCount > 0 ? input.boneIndices.length / vertexCount : 4;
  const inPositions: ArrayLike<number> = input.positions;
  const inCoords: ArrayLike<number> = input.coordinates;
  const inBoneIndices: ArrayLike<number> = input.boneIndices;
  const inWeights: ArrayLike<number> = input.weights;
  const inRimSides: Int8Array = input.rimSides;
  const rGx: number = right.globe[0]!;
  const rGy: number = right.globe[1]!;
  const rGz: number = right.globe[2]!;
  const rOrbit: number = right.orbit;
  const lGx: number = left.globe[0]!;
  const lGy: number = left.globe[1]!;
  const lGz: number = left.globe[2]!;
  const lOrbit: number = left.orbit;
  const pPos0: number = planePos[0]!;
  const pPos1: number = planePos[1]!;
  const pPos2: number = planePos[2]!;
  const pPos3: number = planePos[3]!;
  const pNeg0: number = planeNeg[0]!;
  const pNeg1: number = planeNeg[1]!;
  const pNeg2: number = planeNeg[2]!;
  const pNeg3: number = planeNeg[3]!;
  const besideMouth = (x: number, y: number, z: number): boolean =>
    x >= tragionX && Math.abs(z) <= cheilionZ && y >= sublabialeY && y <= subnasaleY;
  const lipSides: Int8Array = spreadHumanRimSides(
    inPositions, input.indices, inRimSides, input.coincident,
    (v: number): boolean => ownerLining[inCoords[3 * v]!] === 0 &&
      besideMouth(inPositions[3 * v]!, inPositions[3 * v + 1]!, inPositions[3 * v + 2]!),
  );
  for (let v: number = 0; v < vertexCount; ++v) {
    let hasHead: boolean = false;
    const bOff: number = stride * v;
    for (let k: number = 0; k < stride; ++k) {
      if (subtreeMask[inBoneIndices[bOff + k]!] === 1) {
        if (inWeights[bOff + k]! > 0) {
          hasHead = true;
          break;
        }
      }
    }
    const pOff: number = 3 * v;
    const x: number = inPositions[pOff]!;
    const y: number = inPositions[pOff + 1]!;
    const z: number = inPositions[pOff + 2]!;
    if (
      !hasHead &&
      (x < lo0 || x > hi0 || y < lo1 || y > hi1 || z < lo2 || z > hi2)
    )
      continue;
    if (ownerLining[inCoords[pOff]!] === 1) {
      lining.push(v);
      continue;
    }
    let c: number = 0;
    const rim: number = inRimSides[v]!;
    if (rim !== 0) rims.push(v);
    if (besideMouth(x, y, z)) {
      const near: number = rim !== 0 ? rim : lipSides[v]!;
      const side: number =
        near !== 0 ? near : 1000 * y >= input.lipContact(1000 * z) ? 1 : -1;
      c |= side > 0 ? 1 : 3;
    }
    if (z >= 0) {
      const dx: number = x - rGx;
      const dy: number = y - rGy;
      const dz: number = z - rGz;
      if (
        Math.abs(dx) <= rOrbit &&
        Math.abs(dy) <= rOrbit &&
        Math.abs(dz) <= rOrbit &&
        Math.hypot(dx, dy, dz) <= rOrbit
      ) {
        c |= pPos0 * x + pPos1 * y + pPos2 * z + pPos3 >= 0 ? 4 : 8;
      }
    } else {
      const dx: number = x - lGx;
      const dy: number = y - lGy;
      const dz: number = z - lGz;
      if (
        Math.abs(dx) <= lOrbit &&
        Math.abs(dy) <= lOrbit &&
        Math.abs(dz) <= lOrbit &&
        Math.hypot(dx, dy, dz) <= lOrbit
      ) {
        c |= pNeg0 * x + pNeg1 * y + pNeg2 * z + pNeg3 >= 0 ? 4 : 8;
      }
    }
    verticesBuf[faceCount] = v;
    classesBuf[faceCount] = c;
    ++faceCount;
  }
  if (onSubStage !== undefined) {
    onSubStage({
      stage: "faceBinding",
      subStage: "tpsWarpAndClassify",
      milliseconds: performance.now() - tWarp,
      counts: {
        hm08Vertices: units.vertexCount,
        faceVertices: faceCount,
        liningVertices: lining.length,
        rimVertices: rims.length,
      },
    });
  }
  // Lay the region on the face before it binds. Its oral cavity has no
  // counterpart there, for the lining follows its lips' rims.
  const tFit: number = onSubStage === undefined ? 0 : performance.now();
  const vertices: Int32Array = verticesBuf.slice(0, faceCount);
  const taking: Uint8Array = new Uint8Array(vertexCount);
  for (const v of vertices) taking[v] = 1;
  const face: number[] = [];
  for (let t: number = 0; t < input.indices.length; t += 3) {
    const a: number = input.indices[t]!;
    const b: number = input.indices[t + 1]!;
    const c: number = input.indices[t + 2]!;
    if (taking[a] === 1 && taking[b] === 1 && taking[c] === 1)
      face.push(a, b, c);
  }
  const cage: number[] = [];
  for (let f: number = 0; f + 1 < units.polygonStarts.length; ++f) {
    const start: number = units.polygonStarts[f]!;
    for (let k: number = start + 2; k < units.polygonStarts[f + 1]!; ++k)
      cage.push(
        units.polygons[start]!,
        units.polygons[k - 1]!,
        units.polygons[k]!,
      );
  }
  const fit: IHumanBodyTemplateFit | null = fitHumanBodyTemplate(
    {
      positions: warped,
      normals: humanBodyTemplateNormals(warped, cage),
      indices: cage,
      hidden: Uint8Array.from(units.flags, (flag: number): number => flag & 1),
    },
    { positions: input.positions, normals: input.normals, indices: face },
    // The body transfer's share of the bounding box, over the region.
    0.05 * Math.hypot(hi0 - lo0, hi1 - lo1, hi2 - lo2),
  );
  onSubStage?.({
    stage: "faceBinding",
    subStage: "surfaceFit",
    milliseconds: performance.now() - tFit,
    counts: { donorVertices: units.teethStart, stages: fit?.stages ?? 0 },
  });
  // Two subdivisions leave quads of about 2 mm.
  const tSub: number = onSubStage === undefined ? 0 : performance.now();
  const subdivision: IHumanFaceUnitsSubdivision = subdivideHumanFaceUnits(
    units,
    fit?.positions ?? warped,
    2,
  );
  if (onSubStage !== undefined) {
    onSubStage({
      stage: "faceBinding",
      subStage: "subdivide",
      milliseconds: performance.now() - tSub,
      counts: {
        subdividedVertices: subdivision.vertexCount,
        subdividedQuads: subdivision.quads.length / 4,
        stencilEntries: subdivision.stencilStarts[subdivision.vertexCount]!,
      },
    });
  }
  const binding: IHumanFaceUnitsBinding = bindHumanFaceUnits(
    units,
    subdivision,
    input.positions,
    input.normals,
    vertices,
    classesBuf.slice(0, faceCount),
  );
  return {
    units,
    spline,
    warped,
    subdivision,
    binding,
    lining,
    rims,
    lipSides,
  };
}
