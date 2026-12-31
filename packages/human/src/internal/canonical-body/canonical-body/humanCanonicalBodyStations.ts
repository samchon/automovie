import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

// The stock and registered drawings use the same T conversion, independent
// of mass, contact shapes and display radii. Input is forward/up/left metres.
export function humanCanonicalBodyStations(bind: readonly IBind[]): IStations {
  function reflect(v: IAutoMovieVector3): IAutoMovieVector3 {
    return { x: v.z, y: v.y, z: v.x };
  }
  const children = new Map<string, string[]>();
  const position = new Map<string, IAutoMovieVector3>();
  const tip = new Map<string, IAutoMovieVector3 | null>();
  const turnOf = new Map<string, IAutoMovieQuaternion>();
  const heels = new Map<string, { height: number; origin: number }>();
  for (const { bone, parent, position: start, tip: end, heel } of bind) {
    if (parent !== null) {
      const siblings = children.get(parent);
      if (siblings) siblings.push(bone);
      else children.set(parent, [bone]);
    }
    position.set(bone, reflect(start));
    tip.set(bone, end === null ? null : reflect(end));
    turnOf.set(bone, AutoMovieGeometryQuaternion.identity());
    if ((bone === "leftFoot" || bone === "rightFoot") && heel !== undefined)
      heels.set(bone, { height: heel.y, origin: start.y });
  }
  if (heels.size !== 2)
    throw new Error("A canonical body needs both feet's heel points");

  // A preorder interval includes exactly the bones that turn with its root.
  // The first turn of each limb indexes its nested pivots in bind order.
  const order: string[] = [];
  const ranges = new Map<string, { from: number; to: number }>();
  function index(root: string): { from: number; to: number } {
    const from = order.length;
    order.push(root);
    const branches = children.get(root);
    if (branches) for (const child of branches) index(child);
    const range = { from, to: order.length };
    ranges.set(root, range);
    return range;
  }
  function turn(
    root: string,
    rotation: IAutoMovieQuaternion,
    pivot: IAutoMovieVector3,
  ): void {
    function move(p: IAutoMovieVector3): IAutoMovieVector3 {
      return AutoMovieGeometryVector3.add(
        pivot,
        AutoMovieGeometryQuaternion.rotateVector(
          rotation,
          AutoMovieGeometryVector3.subtract(p, pivot),
        ),
      );
    }
    const { from, to } = ranges.get(root) ?? index(root);
    for (let i = from; i < to; ++i) {
      const bone = order[i]!;
      position.set(bone, move(position.get(bone)!));
      const end: IAutoMovieVector3 | null = tip.get(bone)!;
      tip.set(bone, end === null ? null : move(end));
      turnOf.set(
        bone,
        AutoMovieGeometryQuaternion.multiply(rotation, turnOf.get(bone)!),
      );
    }
  }
  function align(
    side: string,
    from: string,
    to: string,
    direction: IAutoMovieVector3,
  ): void {
    const pivot: IAutoMovieVector3 = position.get(`${side}${from}`)!;
    turn(
      `${side}${from}`,
      AutoMovieGeometryMath.rotationBetween(
        AutoMovieGeometryVector3.subtract(position.get(`${side}${to}`)!, pivot),
        direction,
      ),
      pivot,
    );
  }
  function straighten(
    chain: readonly string[],
    direction: IAutoMovieVector3,
  ): void {
    chain.forEach((bone: string, i: number): void => {
      const pivot: IAutoMovieVector3 = position.get(bone)!;
      const end: IAutoMovieVector3 | null =
        i + 1 < chain.length ? position.get(chain[i + 1]!)! : tip.get(bone)!;
      if (end === null) return;
      turn(
        bone,
        AutoMovieGeometryMath.rotationBetween(
          AutoMovieGeometryVector3.subtract(end, pivot),
          direction,
        ),
        pivot,
      );
    });
  }
  const down: IAutoMovieVector3 = AutoMovieGeometryVector3.create(0, -1, 0);
  for (const [side, sign] of [
    ["left", 1],
    ["right", -1],
  ] as const) {
    const lateral: IAutoMovieVector3 = AutoMovieGeometryVector3.create(
      sign,
      0,
      0,
    );
    align(side, "UpperArm", "LowerArm", lateral);
    align(side, "LowerArm", "Hand", lateral);
    align(side, "Hand", "MiddleProximal", lateral);

    // Pronate about the now-lateral forearm until the volar normal,
    // sign * (along x (index - little)), faces -Y.
    const hand: IAutoMovieVector3 = position.get(`${side}Hand`)!;
    const along: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(
      AutoMovieGeometryVector3.subtract(
        position.get(`${side}MiddleProximal`)!,
        hand,
      ),
    );
    const across: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
      position.get(`${side}IndexProximal`)!,
      position.get(`${side}LittleProximal`)!,
    );
    const volar: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(
      AutoMovieGeometryVector3.scale(
        AutoMovieGeometryVector3.cross(along, across),
        sign,
      ),
    );
    const angle: number =
      (AutoMovieGeometryMath.atan2(
        AutoMovieGeometryVector3.dot(
          AutoMovieGeometryVector3.cross(volar, down),
          lateral,
        ),
        AutoMovieGeometryVector3.dot(volar, down),
      ) *
        180) /
      Math.PI;
    turn(
      `${side}LowerArm`,
      AutoMovieGeometryQuaternion.prepareAxisAngle(lateral)(angle),
      position.get(`${side}LowerArm`)!,
    );

    // Straight digits: the bind holds an open hand, and a clinical zero is
    // the extended one with closed fingers (Neutral-0), so each finger points
    // along the arm (`HUMANOID_REST_FRAMES`) and the thumb's two hinges
    // continue its metacarpal.
    for (const finger of ["Index", "Middle", "Ring", "Little"] as const)
      straighten(
        [
          `${side}${finger}Proximal`,
          `${side}${finger}Intermediate`,
          `${side}${finger}Distal`,
        ],
        lateral,
      );
    straighten(
      [`${side}ThumbProximal`, `${side}ThumbDistal`],
      AutoMovieGeometryVector3.normalize(
        AutoMovieGeometryVector3.subtract(
          position.get(`${side}ThumbProximal`)!,
          position.get(`${side}ThumbMetacarpal`)!,
        ),
      ),
    );

    // Straight legs; each foot turns back to its bind orientation.
    align(side, "UpperLeg", "LowerLeg", down);
    align(side, "LowerLeg", "Foot", down);
    turn(
      `${side}Foot`,
      AutoMovieGeometryQuaternion.inverse(turnOf.get(`${side}Foot`)!),
      position.get(`${side}Foot`)!,
    );
  }

  // Floor: the bind's own floor, on which each heel point lies, moves to
  // Y = 0 with the lower foot.
  let floor: number = Infinity;
  for (const [foot, { height, origin }] of heels)
    floor = Math.min(floor, position.get(foot)!.y + height - origin);
  if (floor === Infinity)
    throw new Error("A canonical body needs both feet's heel points");
  function lift(p: IAutoMovieVector3): IAutoMovieVector3 {
    return {
      x: p.x,
      y: p.y - floor,
      z: p.z,
    };
  }
  for (const [bone, point] of position) {
    position.set(bone, lift(point));
    const end = tip.get(bone)!;
    if (end !== null) tip.set(bone, lift(end));
  }
  return { position, tip, turnOf };
}

interface IBind {
  readonly bone: string;
  readonly parent: string | null;
  readonly position: IAutoMovieVector3;
  readonly tip: IAutoMovieVector3 | null;
  readonly heel?: Pick<IAutoMovieVector3, "y">;
}

interface IStations {
  readonly position: ReadonlyMap<string, IAutoMovieVector3>;
  readonly tip: ReadonlyMap<string, IAutoMovieVector3 | null>;
  readonly turnOf: ReadonlyMap<string, IAutoMovieQuaternion>;
}
