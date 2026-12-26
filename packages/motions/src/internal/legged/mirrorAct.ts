import type { IAnimalAct } from "./IAnimalAct";

/**
 * The same act to the other side.
 *
 * A name that begins with `left` or `right` becomes that of the other side, and a place, a turn
 * and a lean go the other way. A joint without a side bends the other way about every axis but
 * the level one across the body, `flexion` or the `x` of a ball, in which both sides are alike. A
 * joint of a side has its axes mirrored already.
 */
export function mirrorAct({ over, beats, stands, rests, swings, ...act }: IAnimalAct): IAnimalAct {
  const mirrorPlaces = (places: Readonly<Record<string, IAnimalAct.IPlace>>) =>
    renamed(places, (place) => ({ ...place, ...negated(place, "x") }));
  const mirrorJoints = (joints: Readonly<Record<string, number>>) =>
    renamed(joints, (degrees, joint) => (SIDE.test(joint) || LEVEL.test(joint) ? degrees : -degrees));
  return {
    ...act,
    ...(over === undefined ? {} : { over: over.map(otherSide) as [string, ...string[]] }),
    beats: beats.map(({ trunk, raised, tucked, bends, ...beat }) => ({
      ...beat,
      ...(trunk === undefined ? {} : { trunk: { ...trunk, ...negated(trunk, "x"), ...negated(trunk, "yaw"), ...negated(trunk, "roll") } }),
      ...(raised === undefined ? {} : { raised: mirrorPlaces(raised) }),
      ...(tucked === undefined ? {} : { tucked: mirrorPlaces(tucked) }),
      ...(bends === undefined ? {} : { bends: mirrorJoints(bends) }),
    })),
    ...(stands === undefined ? {} : {
      stands: renamed(stands, (list) => list.map((stand) => ({
        ...stand,
        ...(stand.at === undefined ? {} : { at: { ...stand.at, ...negated(stand.at, "x") } }),
        ...negated(stand, "turn"),
      }))),
    }),
    ...(rests === undefined ? {} : { rests: rests.map((rest) => ({ ...rest, site: otherSide(rest.site) })) }),
    ...(swings === undefined ? {} : { swings: { ...swings, joints: mirrorJoints(swings.joints) } }),
  };
}

const SIDE: RegExp = /^(left|right)/;
const LEVEL: RegExp = /\.(x|flexion)$/;

function otherSide(name: string): string {
  return name.replace(SIDE, (side) => (side === "left" ? "right" : "left"));
}

function renamed<T>(rows: Readonly<Record<string, T>>, change: (row: T, name: string) => T): Readonly<Record<string, T>> {
  return Object.fromEntries(Object.entries(rows).map(([name, row]) => [otherSide(name), change(row, name)]));
}

function negated<K extends string>(row: { readonly [P in K]?: number | null }, key: K): { readonly [P in K]?: number } {
  const value: number | null | undefined = row[key];
  return value === undefined || value === null ? {} : { [key]: -value } as { readonly [P in K]?: number };
}
