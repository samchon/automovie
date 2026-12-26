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
  const children: Map<string, string[]> = new Map();
  for (const bone of bind)
    if (bone.parent !== null)
      children.set(bone.parent, [
        ...(children.get(bone.parent) ?? []),
        bone.bone,
      ]);
  const position: Map<string, IAutoMovieVector3> = new Map();
  const tip: Map<string, IAutoMovieVector3 | null> = new Map();
  const turnOf: Map<string, IAutoMovieQuaternion> = new Map();
  for (const bone of bind) {
    position.set(bone.bone, reflect(bone.position));
    tip.set(bone.bone, bone.tip === null ? null : reflect(bone.tip));
    turnOf.set(bone.bone, AutoMovieGeometryQuaternion.identity());
  }
  function descendants(root: string): string[] {
    return [root, ...(children.get(root) ?? []).flatMap(descendants)];
  }
  function turn(
    bones: readonly string[],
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
    for (const bone of bones) {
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
      descendants(`${side}${from}`),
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
        descendants(bone),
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
      descendants(`${side}LowerArm`),
      AutoMovieGeometryQuaternion.prepareAxisAngle(lateral)(angle),
      position.get(`${side}LowerArm`)!,
    );

    // Straight digits: the bind holds a relaxed hand, and a clinical zero is
    // the extended one (Neutral-0), so each finger lies in the palm's plane
    // along its own knuckle line and the thumb's two hinges continue its
    // metacarpal.
    for (const finger of ["Index", "Middle", "Ring", "Little"] as const) {
      const line: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
        position.get(`${side}${finger}Intermediate`)!,
        position.get(`${side}${finger}Proximal`)!,
      );
      straighten(
        [
          `${side}${finger}Proximal`,
          `${side}${finger}Intermediate`,
          `${side}${finger}Distal`,
        ],
        AutoMovieGeometryVector3.normalize(
          AutoMovieGeometryVector3.create(line.x, 0, line.z),
        ),
      );
    }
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
      descendants(`${side}Foot`),
      AutoMovieGeometryQuaternion.inverse(turnOf.get(`${side}Foot`)!),
      position.get(`${side}Foot`)!,
    );
  }

  // Floor: the bind's own floor, on which each heel point lies, moves to
  // Y = 0 with the lower foot.
  let floor: number = Infinity;
  for (const bone of bind)
    if (bone.heel !== undefined)
      floor = Math.min(
        floor,
        position.get(bone.bone)!.y + bone.heel.y - bone.position.y,
      );
  if (floor === Infinity)
    throw new Error("A canonical body needs both feet's heel points");
  function lift(p: IAutoMovieVector3): IAutoMovieVector3 {
    return {
      x: p.x,
      y: p.y - floor,
      z: p.z,
    };
  }
  for (const bone of bind) {
    position.set(bone.bone, lift(position.get(bone.bone)!));
    const end: IAutoMovieVector3 | null = tip.get(bone.bone)!;
    tip.set(bone.bone, end === null ? null : lift(end));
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
