import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
} from "@automovie/geometry";
import type {
  IAutoMovieMeshMorphTarget,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanJawRig } from "./IHumanJawRig";
import type { IHumanJawTargetInput } from "./IHumanJawTargetInput";
import type { IHumanJawTargetShape } from "./IHumanJawTargetShape";
import type { IHumanJawTargets } from "./IHumanJawTargets";
import type { IHumanOralTransfer } from "./IHumanOralTransfer";
import { leastHumanShift } from "./leastHumanShift";
import { prepareHumanLipCompression } from "./prepareHumanLipCompression";
import { prepareHumanLipOpening } from "./prepareHumanLipOpening";
import { prepareHumanMandibularClearance } from "./prepareHumanMandibularClearance";
import { prepareHumanOralTransfer } from "./prepareHumanOralTransfer";
import { subtractHumanJawCorrective } from "./subtractHumanJawCorrective";

/**
 * The skin targets of the ARKit jaw channels: what the jaw's turn about its
 * joint leaves of each channel's motion on the face.
 *
 * A channel turns the jaw joint (`IAutoMovieModel.expressionJoints`), and the
 * skin blends that turn by each vertex's jaw weight `w`. The face should move
 * instead as the mandible moves, its turn and its slide blended the same way,
 * plus the soft tissue `S`, what the lips do beyond the bone:
 *
 * `P(v) = B(M, w)(v) + S(v)`
 *
 * for the jaw rig's motion `M` and the skin's dual quaternion blend `B` of a
 * motion with the identity.
 *
 * For opening, the free edges follow this person's incisor travel
 * (`prepareHumanLipOpening`), and that is the whole of `S` on the skin. The
 * lining follows it. Every channel on the indexed mouth uses one tissue transfer.
 * Opening carries the whole lip through its central and
 * corner controls. The free lining extends the resulting boundary motion
 * with the same harmonic operator as its jaw shares. The mucosa bound to
 * the bone has none, so it rides the jaw as the lower teeth do: the gums and
 * the floor's lining on the mandible, the palate's on the maxilla (Gray 1918,
 * XI.2a; `prepareHumanMouthLiningBinding`).
 *
 * A target shift `d` added before the skin turns by the blend's linear part
 * `L`, so the target stores `d = L^-1 (P(v) - B(J, w)(v))` for the joint's
 * turn `J`, which reproduces `P` at the channel's full weight, and the normal
 * delta `L^-1 n(P) - n` for the normal `n(P)` of the surface `P` makes, which
 * the skinning turns back into it. Pose space deformation stores a corrective
 * so, in the rest pose, by the inverse of the skinning (Lewis, Cordner and
 * Fong 2000).
 *
 * `jawOpen` slides nothing past its turn about the joint, and its target is
 * the corrective `jaw_open_corrective`, driven linearly by the jaw's flexion
 * through the channel's flexion to the flexion limit, so a pose's jaw and the
 * channel's open the same face. `jawLeft`, `jawRight` and `jawForward` keep
 * their channel's name.
 *
 * After compression against the dental envelope, the soft tissues
 * share a displacement field through their thickness (`prepareHumanOralTransfer`).
 * A direct shape has zero rigid displacement and uses the same material
 * neighbours as the jaw. The turn also drives the opening
 * corrective. Each channel other than jawOpen therefore stores the difference
 * from the opening at its flexion, for positions and normals alike.
 *
 * References: J. P. Lewis, M. Cordner and N. Fong, "Pose space deformation: a
 * unified approach to shape interpolation and skeleton-driven deformation",
 * SIGGRAPH 2000, doi:10.1145/344779.344862; L. Kavan et al., "Geometric
 * skinning with approximate dual quaternion blending", ACM TOG 27(4), 2008.
 *
 * @param input The jaw, rest positions and jaw weights, the direct shapes of
 *   the face, the lining's vertices and its field, and the target storer
 *   (`prepareMorphTargetShape`).
 * @returns Direct face shapes in their given order and separate articulation targets.
 */
export function prepareHumanJawTargets(
  input: IHumanJawTargetInput,
): IHumanJawTargets {
  /** Read vertex `v` of `positions` into `out`. */
  function read(positions: ArrayLike<number>, v: number, out: number[]): void {
    out[0] = positions[3 * v]!;
    out[1] = positions[3 * v + 1]!;
    out[2] = positions[3 * v + 2]!;
  }

  /** Flat 12-float rigid transform (`r00..r22, tx, ty, tz`) per unique jaw weight via exact dual-quaternion blend `[STILL, motion]`. */
  function prepareBlend(
    motion: IAutoMovieRigidTransform,
    countInverse: boolean,
  ): (weight: number) => Float64Array {
    const mq = motion.rotation;
    const mt = motion.position;
    const mqx: number = mq.x;
    const mqy: number = mq.y;
    const mqz: number = mq.z;
    const mqw: number = mq.w;
    const mdx: number = mt.x * mqw + mt.y * mqz - mt.z * mqy;
    const mdy: number = -mt.x * mqz + mt.y * mqw + mt.z * mqx;
    const mdz: number = mt.x * mqy - mt.y * mqx + mt.z * mqw;
    const mdw: number = -mt.x * mqx - mt.y * mqy - mt.z * mqz;
    const made: Map<number, Float64Array> = new Map();
    return (weight: number): Float64Array => {
      let mat: Float64Array | undefined = made.get(weight);
      if (mat === undefined) {
        const w0: number = 1 - weight;
        const w1: number = weight;
        // Exact dual-quaternion linear blend matching AutoMovieGeometryRigidTransform.blend([STILL, motion], [1-w, w]).
        const heaviestIsMotion: boolean = w1 > w0;
        const maxW: number = heaviestIsMotion ? w1 : w0;
        const s0: number = w0 / maxW;
        const s1: number = w1 / maxW;
        // dot(STILL, motion) === mqw; align non-heaviest hemisphere to heaviest.
        let k0: number = s0;
        let k1: number = s1;
        if (mqw < 0) {
          if (heaviestIsMotion) k0 = -s0;
          else k1 = -s1;
        }
        const rx: number = k1 * mqx;
        const ry: number = k1 * mqy;
        const rz: number = k1 * mqz;
        const rw: number = k0 + k1 * mqw;
        const dx: number = k1 * mdx;
        const dy: number = k1 * mdy;
        const dz: number = k1 * mdz;
        const dw: number = k1 * mdw;
        const lenSq: number = rx * rx + ry * ry + rz * rz + rw * rw;
        const invLen: number = 1 / Math.sqrt(lenSq);
        const invSq: number = 1 / lenSq;
        const qx: number = rx * invLen;
        const qy: number = ry * invLen;
        const qz: number = rz * invLen;
        const qw: number = rw * invLen;
        const xx: number = qx * qx;
        const yy: number = qy * qy;
        const zz: number = qz * qz;
        const xy: number = qx * qy;
        const xz: number = qx * qz;
        const yz: number = qy * qz;
        const wx: number = qw * qx;
        const wy: number = qw * qy;
        const wz: number = qw * qz;
        mat = new Float64Array(12);
        mat[0] = 1 - 2 * (yy + zz);
        mat[1] = 2 * (xy - wz);
        mat[2] = 2 * (xz + wy);
        mat[3] = 2 * (xy + wz);
        mat[4] = 1 - 2 * (xx + zz);
        mat[5] = 2 * (yz - wx);
        mat[6] = 2 * (xz - wy);
        mat[7] = 2 * (yz + wx);
        mat[8] = 1 - 2 * (xx + yy);
        mat[9] = (rw * dx - dw * rx + ry * dz - rz * dy) * invSq;
        mat[10] = (rw * dy - dw * ry + rz * dx - rx * dz) * invSq;
        mat[11] = (rw * dz - dw * rz + rx * dy - ry * dx) * invSq;
        if (track) {
          ++blendedFrames;
          if (countInverse) ++inverseTurns;
        }
        made.set(weight, mat);
      }
      return mat;
    };
  }

  function applyMat(mat: Float64Array, from: readonly number[], out: number[]): void {
    const x: number = from[0]!;
    const y: number = from[1]!;
    const z: number = from[2]!;
    out[0] = mat[0]! * x + mat[1]! * y + mat[2]! * z + mat[9]!;
    out[1] = mat[3]! * x + mat[4]! * y + mat[5]! * z + mat[10]!;
    out[2] = mat[6]! * x + mat[7]! * y + mat[8]! * z + mat[11]!;
  }

  function solveMat(mat: Float64Array, from: readonly number[], out: number[]): void {
    const x: number = from[0]!;
    const y: number = from[1]!;
    const z: number = from[2]!;
    out[0] = mat[0]! * x + mat[3]! * y + mat[6]! * z;
    out[1] = mat[1]! * x + mat[4]! * y + mat[7]! * z;
    out[2] = mat[2]! * x + mat[5]! * y + mat[8]! * z;
  }

  type IPlacement = (point: readonly number[], out: number[]) => void;

  function placement(mat: Float64Array): IPlacement {
    if (track) ++placementCallbacks;
    return (point: readonly number[], out: number[]): void => applyMat(
      mat,
      point,
      out,
    );
  }

  const { jaw, positions, jawWeights, onSubStage }: typeof input = input;
  const leastShift: number = leastHumanShift(input.accuracy);
  const track: boolean = onSubStage !== undefined;
  const tArticulation: number = track ? performance.now() : 0;
  let oralTransferApplies: number = 0;
  let shapeCalls: number = 0;
  let blendedFrames: number = 0;
  let inverseTurns: number = 0;
  let placementCallbacks: number = 0;
  let correctiveSolves: number = 0;
  const rest: ArrayLike<number> = input.restPositions ?? positions;
  const { liningField, rimSides, lipSides, mouth, lipContact }: typeof input = input;
  const { redistributeJaw }: typeof input = input;
  let bound: Float64Array = jawWeights;
  const vertexCount: number = positions.length / 3;
  const shift: Float64Array = new Float64Array(3 * vertexCount);
  const posed: Float64Array = new Float64Array(3 * vertexCount);
  const soft: Float64Array = new Float64Array(3 * vertexCount);
  const movedBuf: Int32Array = new Int32Array(vertexCount);
  const lining: Uint8Array = new Uint8Array(vertexCount);
  for (const v of input.lining) lining[v] = 1;

  // The jaw, lining and lip paths each contribute their own support.
  const weighed: number[] = [];
  const support: Uint8Array = new Uint8Array(vertexCount);
  for (let v: number = 0; v < vertexCount; ++v)
    if (jawWeights[v]! > 0) {
      support[v] = 1;
      weighed.push(v);
    }
  function include(v: number, role: number = 1): void {
    if (support[v] === 0) {
      support[v] = role;
      weighed.push(v);
    }
  }
  if (liningField) for (const v of liningField.vertices) include(v);

  // A lip path can include fixed vertices. Without an indexed oral
  // field a lateral jaw motion has no reason to visit those extra rows.
  const common: number = weighed.length;
  const oralOnly: number = 2;
  function includeLip(v: number): void {
    include(v, oralOnly);
  }

  const pivot: readonly number[] = jaw.pivot;
  const open: IHumanJawRig.IMotion | undefined = jaw.channels.find(
    (c: IHumanJawRig.IMotion): boolean => c.channel === "jawOpen",
  );
  const targets: IAutoMovieMeshMorphTarget[] = [];
  let compression: ReturnType<typeof prepareHumanLipCompression> | undefined;
  let clearance: ReturnType<typeof prepareHumanMandibularClearance> | undefined;
  const point: number[] = [0, 0, 0];
  const joint: number[] = [0, 0, 0];
  const mh: number[] = [0, 0, 0];
  let opening: IHumanJawTargetShape | undefined;
  let transfer: IHumanOralTransfer | null = null;
  const coupled: boolean = mouth !== undefined && input.indices !== undefined &&
    input.lining.length > 0 && open !== undefined;

  // The same set of bone-bound lining vertices controls the wall distance
  // and the material transfer. A free vertex never contributes to the wall.
  let attached: Uint8Array | undefined;
  function wall(): Uint8Array {
    if (attached) return attached;
    attached = lining.slice();
    if (liningField) for (const v of liningField.vertices) attached[v] = 0;
    return attached;
  }

  /** Prepare each wall only when a relative tissue motion reaches it. */
  function prepareWalls(): void {
    if (!mouth || compression) return;
    compression = prepareHumanLipCompression(mouth, positions);
    if (input.indices && input.lining.length)
      clearance = prepareHumanMandibularClearance(
        mouth, positions, input.indices, wall(), jawWeights,
      );
  }

  /** Extend the skin motion with the fixed jaw or the jaw at this key. */
  function extendLining(posed?: Float64Array, harmonic: boolean = true): void {
    if (harmonic && liningField) {
      // Reconstruct the boundary displacement, including the rigid jaw.
      // The fixed head has no row in the compact channel vertex list.
      const { row, vertex, weight }: typeof liningField.field.boundary =
        liningField.field.boundary;
      const load: Float64Array = new Float64Array(
        3 * liningField.field.vertices.length,
      );
      for (let e: number = 0; e < row.length; ++e) {
        const v: number = vertex[e]!;
        const from: Float64Array | undefined = support[v] ? posed : undefined;
        for (let k: number = 0; k < 3; ++k) {
          const j: number = 3 * v + k;
          const turned: number = from === undefined
            ? 0
            : from[j]! - positions[j]!;
          load[3 * row[e]! + k]! += weight[e]! * (turned + soft[j]!);
        }
      }
      const found: Float64Array = liningField.field.solve(load, 3);
      for (let i: number = 0; i < liningField.vertices.length; ++i)
        for (let k: number = 0; k < 3; ++k) {
          const j: number = 3 * liningField.vertices[i]! + k;
          const turned: number =
            posed === undefined ? 0 : posed[j]! - positions[j]!;
          soft[j] = found[3 * liningField.rows[i]! + k]! - turned;
        }
    }
  }

  const channels: readonly IHumanJawRig.IMotion[] =
    open === undefined || open === jaw.channels[0]
      ? jaw.channels
      : [
          open,
          ...jaw.channels.filter((c: IHumanJawRig.IMotion): boolean => c !== open),
        ];
  function articulate(channel: IHumanJawRig.IMotion): void {
    const [qx, qy, qz, qw]: typeof channel.rotation = channel.rotation;
    const rotation: IAutoMovieQuaternion = { x: qx, y: qy, z: qz, w: qw };
    const [x, y, z]: readonly number[] = pivot;
    const turned: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
      rotation,
      { x: x!, y: y!, z: z! },
    );
    /** The turn about the joint with a slide after it. */
    const slid = (
      [dx, dy, dz]: typeof channel.residual,
    ): IAutoMovieRigidTransform => ({
      position: {
        x: x! - turned.x + dx,
        y: y! - turned.y + dy,
        z: z! - turned.z + dz,
      },
      rotation,
    });
    const turn: IAutoMovieRigidTransform = slid([0, 0, 0]);
    const slide: IAutoMovieRigidTransform = slid(channel.residual);
    const placeTurn: (weight: number) => Float64Array = prepareBlend(turn, true);
    // The rotation is shared. Only a different translation needs a second
    // blend, and only the joint's turn ever carries a normal back to rest.
    const placeJaw: (weight: number) => Float64Array =
      Object.is(turn.position.x, slide.position.x) &&
      Object.is(turn.position.y, slide.position.y) &&
      Object.is(turn.position.z, slide.position.z)
        ? placeTurn
        : prepareBlend(slide, false);
    // The lip path adds its vertices to the common ones, so it comes before the list of them.
    const lip: ReturnType<ReturnType<typeof prepareHumanLipOpening>> | undefined =
      channel === open && mouth && lipContact && rimSides?.some((
        side: number,
      ): boolean => side !== 0)
        ? prepareHumanLipOpening(mouth, rimSides, lipContact, positions, lining, includeLip, pivot, lipSides)(
            channel,
            jaw.flexionLimit,
          )
        : undefined;
    const whole: boolean = channel === open || coupled;
    const vertices: number[] = whole ? [...weighed] : weighed.slice(0, common);

    if (coupled) prepareWalls();
    const relief: ReturnType<typeof prepareHumanLipCompression> | undefined =
      coupled ? compression : undefined;
    const rigid: IPlacement | undefined =
      channel !== open && relief && clearance
        ? placement(placeJaw(1))
        : undefined;
    // Read the soft component on the skin. The lining follows it afterwards.
    for (let k: number = 0; k < vertices.length; ++k) {
      const v: number = vertices[k]!;
      const vOff: number = 3 * v;
      read(positions, v, point);
      applyMat(placeJaw(jawWeights[v]!), point, mh);
      if (lining[v] !== 1) {
        lip?.(v, point, mh, soft);
        // The free lining must inherit any change to its rim's motion.
        if (rigid && clearance) clearance(v, point, mh, soft, rigid);
      }
      posed[vOff] = mh[0]!;
      posed[vOff + 1] = mh[1]!;
      posed[vOff + 2] = mh[2]!;
    }
    extendLining(posed, coupled || lip !== undefined);

    // The oral field lives in posed space. Complete the displacement
    // before subtracting the joint or storing a sparse corrective.
    if (coupled) {
      for (let k: number = 0; k < vertices.length; ++k) {
        const v: number = vertices[k]!;
        const i: number = 3 * v;
        const px: number = posed[i]! + soft[i]!;
        const py: number = posed[i + 1]! + soft[i + 1]!;
        const pz: number = posed[i + 2]! + soft[i + 2]!;
        soft[i] = px + (relief?.(v, px, py, pz) ?? 0) - positions[i]!;
        soft[i + 1] = py - positions[i + 1]!;
        soft[i + 2] = pz - positions[i + 2]!;
      }
      if (channel === open)
        transfer = prepareHumanOralTransfer({
          positions, indices: input.indices!, mouth: mouth!, lining, attached: wall(),
          pivot, jawWeights, opening: soft,
        });
      if (transfer) {
        if (channel === open) {
          if (redistributeJaw) {
            bound = jawWeights.slice();
            transfer.bind((v: number, share: number): void => {
              bound[v] = redistributeJaw(v, share);
            });
          }
          // The opening determines the common support, and a stationary head
          // vertex may acquire jaw weight by it.
          for (const v of transfer.vertices) {
            if (support[v]) continue;
            include(v);
            vertices.push(v);
            const vOff: number = 3 * v;
            posed[vOff] = positions[vOff]!;
            posed[vOff + 1] = positions[vOff + 1]!;
            posed[vOff + 2] = positions[vOff + 2]!;
          }
        }
        if (onSubStage !== undefined) ++oralTransferApplies;
        transfer.apply(soft, placement(placeTurn(1)));
      }
    }
    const base: ArrayLike<number> = coupled ? positions : posed;
    let movedCount: number = 0;
    for (let k: number = 0; k < vertices.length; ++k) {
      const v: number = vertices[k]!;
      const vOff: number = 3 * v;
      const mat: Float64Array = placeTurn(bound[v]!);
      read(rest, v, point);
      applyMat(mat, point, joint);
      for (let axis: number = 0; axis < 3; ++axis)
        point[axis] = base[vOff + axis]! + soft[vOff + axis]! - joint[axis]!;
      // The inverse turn fixes the zero vector exactly.
      if (point[0] === 0 && point[1] === 0 && point[2] === 0) continue;
      if (track) ++correctiveSolves;
      solveMat(mat, point, joint);
      const [jx, jy, jz]: number[] = joint;
      if (AutoMovieGeometryMath.hypot(jx!, jy!, jz!) <= leastShift) continue;
      shift[vOff] = jx!;
      shift[vOff + 1] = jy!;
      shift[vOff + 2] = jz!;
      movedBuf[movedCount++] = v;
    }
    for (let k: number = 0; k < vertices.length; ++k) {
      const vOff: number = 3 * vertices[k]!;
      posed[vOff] = 0;
      posed[vOff + 1] = 0;
      posed[vOff + 2] = 0;
      soft[vOff] = 0;
      soft[vOff + 1] = 0;
      soft[vOff + 2] = 0;
    }
    // The two or three points of the curve below lie on the same line. It
    // holds the endpoint outputs outside the interval.
    const weight: number = opening === undefined || open === undefined
      ? 0
      : Math.max(0, Math.min(channel.flexion, Math.max(open.flexion, jaw.flexionLimit))) /
        open.flexion;
    if (movedCount === 0 && weight === 0) return;
    // The buffer serves the next channel too, so the target keeps a list of its own.
    const moved: number[] = Array.from(movedBuf.subarray(0, movedCount).sort());
    // The target's surface is the posed one, and its normals turn back by the
    // skinning's inverse (`prepareMorphTargetShape`).
    if (onSubStage !== undefined) ++shapeCalls;
    const stored: IHumanJawTargetShape = input.shape(shift, moved, {
      at: (v: number, out: number[]): void => {
        for (let axis: number = 0; axis < 3; ++axis)
          point[axis] = rest[3 * v + axis]! + shift[3 * v + axis]!;
        applyMat(placeTurn(bound[v]!), point, out);
      },
      back: (v: number, normal: readonly number[], out: number[]): void =>
        solveMat(placeTurn(bound[v]!), normal, out),
    });
    for (let k: number = 0; k < movedCount; ++k) {
      const vOff: number = 3 * moved[k]!;
      shift[vOff] = 0;
      shift[vOff + 1] = 0;
      shift[vOff + 2] = 0;
    }
    if (channel.channel !== "jawOpen") {
      const residual: IHumanJawTargetShape = weight === 0
        ? stored
        : subtractHumanJawCorrective(stored, opening!, weight);
      targets.push({ name: channel.channel, ...residual });
      return;
    }
    opening = stored;
    const full: number = open!.flexion;
    targets.push({
      name: "jaw_open_corrective",
      ...stored,
      weight: {
        factors: [
          {
            coordinate: { of: "jaw", axis: "flexion" },
            curve: {
              points:
                jaw.flexionLimit > full
                  ? [
                      { source: 0, output: 0 },
                      { source: full, output: 1 },
                      { source: jaw.flexionLimit, output: jaw.flexionLimit / full },
                    ]
                  : [
                      { source: 0, output: 0 },
                      { source: full, output: 1 },
                    ],
            },
          },
        ],
      },
    });
  }
  // The opening channel establishes jaw weights for every remaining target.
  for (const channel of channels) articulate(channel);
  if (onSubStage !== undefined) {
    onSubStage({
      stage: "faceUnits",
      subStage: "jawArticulation",
      milliseconds: performance.now() - tArticulation,
      counts: {
        articulationChannels: channels.length,
        articulationTargets: targets.length,
        blendedFrames,
        inverseTurns,
        placementCallbacks,
        correctiveSolves,
        oralTransferApplies,
        shapeCalls,
      },
    });
  }
  return { face: prepareDirectFace(transfer), articulation: targets };

  function prepareDirectFace(
    oral: IHumanOralTransfer | null,
  ): IAutoMovieMeshMorphTarget[] {
    const tDirect: number = track ? performance.now() : 0;
    let directOralTransferApplies: number = 0;
    let directShapeCalls: number = 0;
    // Direct facial channels have no jaw turn. Use the same wall and
    // displacement field, computing the normal fan only on the final shape.
    const face: IAutoMovieMeshMorphTarget[] = [];
    if (oral && input.face?.length) {
      for (const v of weighed) support[v] = 0;
      for (const v of oral.vertices) support[v] = 1;
    }
    for (const source of input.face ?? []) {
      // Every shape of the face is a sparse list.
      const indices: readonly number[] | Uint32Array = source.indices!;
      const sPos: readonly number[] | Float32Array = source.positions;
      let field: IHumanOralTransfer | null = null;
      if (oral !== null) {
        for (let row: number = 0; row < indices.length; ++row) {
          const v: number = indices[row]!;
          if (support[v] === 1 && lining[v] === 0) {
            const rOff: number = 3 * row;
            if (
              sPos[rOff] !== 0 ||
              sPos[rOff +
              1] !== 0 ||
              sPos[rOff +
              2] !== 0
            ) {
              field = oral;
              break;
            }
          }
        }
      }
      if (!field && source.normals !== null) {
        face.push(source);
        continue;
      }
      const vertices: number[] = field ? [...field.vertices] : [];
      if (field) prepareWalls();
      for (let row: number = 0; row < indices.length; ++row) {
        const v: number = indices[row]!;
        if (field && lining[v]) continue;
        const i: number = 3 * v;
        const rOff: number = 3 * row;
        soft[i] = sPos[rOff]!;
        soft[i + 1] = sPos[rOff + 1]!;
        soft[i + 2] = sPos[rOff + 2]!;
        if (!field || !support[v]) vertices.push(v);
        else if (clearance) {
          read(positions, v, point);
          clearance(v, point, point, soft);
        }
      }
      if (field) {
        extendLining();
        const fVerts: readonly number[] = field.vertices;
        for (let k: number = 0; k < fVerts.length; ++k) {
          const v: number = fVerts[k]!;
          const i: number = 3 * v;
          const sx: number = soft[i]!;
          const sy: number = soft[i + 1]!;
          const sz: number = soft[i + 2]!;
          if (sx === 0 && sy === 0 && sz === 0) continue;
          soft[i] =
            sx +
            compression!(
              v,
              positions[i]! + sx,
              positions[i + 1]! + sy,
              positions[i + 2]! + sz,
            );
        }
        if (track) ++directOralTransferApplies;
        field.apply(soft);
      }
      let moved: number[];
      if (field) {
        moved = [];
        for (let k: number = 0; k < vertices.length; ++k) {
          const v: number = vertices[k]!;
          const i: number = 3 * v;
          if (
            AutoMovieGeometryMath.hypot(soft[i]!, soft[i + 1]!, soft[i + 2]!) >=
            leastShift
          )
            moved.push(v);
        }
      } else {
        moved = vertices;
      }
      if (track) ++directShapeCalls;
      face.push({ name: source.name, ...input.shape(soft, moved) });
      for (let k: number = 0; k < vertices.length; ++k) {
        const vOff: number = 3 * vertices[k]!;
        soft[vOff] = 0;
        soft[vOff + 1] = 0;
        soft[vOff + 2] = 0;
      }
    }
    if (onSubStage !== undefined) {
      onSubStage({
        stage: "faceUnits",
        subStage: "jawDirectFace",
        milliseconds: performance.now() - tDirect,
        counts: {
          directFaceChannels: input.face?.length ?? 0,
          directFaceTargets: face.length,
          oralTransferApplies: directOralTransferApplies,
          shapeCalls: directShapeCalls,
        },
      });
    }
    return face;
  }
}
