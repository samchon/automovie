import type {
  IAutoMovieModelProducts,
  IAutoMovieModelRig,
  IAutoMovieRigBend,
  IAutoMovieRigCoordinate,
  IAutoMovieRigCoupling,
  IAutoMovieRigCouplingTie,
  IAutoMovieRigidTransform,
  IAutoMovieRigLoose,
  IAutoMovieRigLooseMatter,
  IAutoMovieRigRelation,
  IAutoMovieRigSite,
  IAutoMovieRigSymmetryMap,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareCompose } from "../rigid-transforms/rigidTransform/prepareCompose";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { rotateVector } from "../rotation/quaternion";
import type { INestedRig } from "./INestedRig";

type Stated = IAutoMovieModelProducts.IStatedRig;

/**
 * Give what a nested model states for its rig to the model that holds it.
 *
 * Its names become those that its parts and joints have there. Its root link is no link
 * there, so what stands in the frame of that link moves to the one that carries it, and what
 * stands in the frame of the root moves to the root of the outer model. Its materials,
 * its sets of landmarks and its sounds keep their names, by which others ask for them.
 *
 * @param nested What it states and its place.
 * @param carrier The link of the outer model that carries it.
 * @param link Its root link in the frame of that carrier, at rest.
 * @param root Its root link in the frame of the outer root, at rest.
 */
export function nestStatedRig(
  nested: INestedRig,
  carrier: string,
  link: IAutoMovieRigidTransform,
  root: IAutoMovieRigidTransform,
): Stated {
  const { stated, names } = nested;
  const onLink: (frame: IAutoMovieRigidTransform) => IAutoMovieRigidTransform =
    prepareCompose(link);
  const pointOnLink: (point: IAutoMovieVector3) => IAutoMovieVector3 =
    preparePoint(link);
  const pointInRoot: (point: IAutoMovieVector3) => IAutoMovieVector3 =
    preparePoint(root);
  const {
    couplings,
    shares,
    channels,
    carriers,
    symmetries,
    habits,
    loose,
    relations,
    landmarks,
    sounds,
    coordinates,
    sites,
    ends,
    ...kept
  } = stated;
  return {
    ...kept,
    ...(couplings && { couplings: couplings.map(coupling) }),
    ...(shares && {
      shares: shares.map(({ id, parts }) => ({
        id: name(id),
        parts: parts.map((part) => ({
          ...part,
          coordinate: at(part.coordinate),
        })),
      })),
    }),
    ...(channels && {
      channels: channels.map((channel) => ({
        ...channel,
        id: name(channel.id),
      })),
    }),
    ...(carriers && {
      carriers: carriers.map((row) => ({
        ...row,
        link: name(row.link),
        ends: row.ends.map(name),
      })),
    }),
    ...(symmetries && {
      symmetries: symmetries.map((symmetry) => ({
        ...symmetry,
        id: name(symmetry.id),
        map: map(symmetry.map),
        parts: symmetry.parts.map((part) => ({
          ...part,
          from: name(part.from),
          to: name(part.to),
        })),
        values: symmetry.values.map((value) => ({
          ...value,
          coordinate: at(value.coordinate),
        })),
        ...(symmetry.preferred && { preferred: symmetry.preferred.map(name) }),
      })),
    }),
    ...(habits && {
      habits: habits.map((habit) => ({ ...habit, id: name(habit.id) })),
    }),
    ...(loose && { loose: loose.map(part) }),
    ...(relations && { relations: relations.map(relation) }),
    ...(landmarks && {
      landmarks: landmarks.map((set) => ({
        ...set,
        points: set.points.map((point) => ({
          ...point,
          source: point.source.map((source) =>
            source.type === "surface"
              ? source
              : {
                  ...source,
                  joint: name(source.joint),
                  ...(source.joint === nested.root && {
                    offset: pointOnLink(source.offset ?? { x: 0, y: 0, z: 0 }),
                  }),
                },
          ),
        })),
      })),
    }),
    ...(sounds && {
      sounds: sounds.map((sound) => ({
        ...sound,
        values: sound.values.map((value) => ({ ...value, ...at(value) })),
      })),
    }),
    ...(coordinates && { coordinates: coordinates.map(coordinate) }),
    ...(sites && { sites: sites.map(site) }),
    ...(ends && { ends: ends.map(end) }),
  };

  function name(id: string): string {
    return id === nested.root ? carrier : (names.get(id) ?? id);
  }

  function at(coordinate: IAutoMovieRigCoordinate): IAutoMovieRigCoordinate {
    return { ...coordinate, of: name(coordinate.of) };
  }

  function coordinate(
    row: IAutoMovieModelRig.ICoordinate,
  ): IAutoMovieModelRig.ICoordinate {
    return {
      ...row,
      coordinate: at(row.coordinate),
      ...(row.rangeBy && {
        rangeBy: { ...row.rangeBy, coordinate: at(row.rangeBy.coordinate) },
      }),
    };
  }

  function coupling(row: IAutoMovieRigCoupling): IAutoMovieRigCoupling {
    const id: string = name(row.id);
    switch (row.type) {
      case "sum":
        return {
          ...row,
          ...tie(row),
          id,
          terms: row.terms.map((term) => ({
            ...term,
            coordinate: at(term.coordinate),
            ...(term.times && { times: at(term.times) }),
          })),
          ...(row.holds && { holds: at(row.holds) }),
        };
      case "table":
        return {
          ...row,
          ...tie(row),
          id,
          leader: at(row.leader),
          follower: at(row.follower),
        };
      case "rod":
        return {
          ...row,
          ...tie(row),
          id,
          leader: at(row.leader),
          follower: at(row.follower),
        };
      case "swing":
        return {
          ...row,
          ...tie(row),
          id,
          ball: name(row.ball),
          follower: at(row.follower),
        };
      case "loop":
        return { ...row, id, a: name(row.a), b: name(row.b) };
      case "latch":
        return { ...row, id, locked: at(row.locked), by: at(row.by) };
    }
  }

  function tie(
    row: IAutoMovieRigCouplingTie,
  ): Pick<IAutoMovieRigCouplingTie, "while"> {
    return row.while
      ? {
          while: row.while.map((condition) => ({
            ...condition,
            coordinate: at(condition.coordinate),
          })),
        }
      : {};
  }

  function relation(row: IAutoMovieRigRelation): IAutoMovieRigRelation {
    const id: string = name(row.id);
    switch (row.type) {
      case "apart":
        return { ...row, id, a: row.a.map(name), b: row.b.map(name) };
      case "inside":
        return {
          ...row,
          id,
          group: row.group.map(name),
          volume: row.volume.map(name),
        };
      case "covered":
        return { ...row, id, of: name(row.of), on: name(row.on) };
    }
  }

  function site(row: IAutoMovieRigSite): IAutoMovieRigSite {
    const { on, surface } = row;
    return {
      ...row,
      id: name(row.id),
      on: on.type === "loose"
        ? { ...on, id: name(on.id) }
        : {
            ...on,
            id: name(on.id),
            frame: on.id === nested.root ? onLink(on.frame) : on.frame,
          },
      surface: surface.type === "solid"
        ? { ...surface, solid: name(surface.solid) }
        : surface,
    };
  }

  function end(row: IAutoMovieModelRig.IEnd): IAutoMovieModelRig.IEnd {
    const moved: boolean = row.from === nested.root;
    return {
      ...row,
      id: name(row.id),
      from: name(row.from),
      site: name(row.site),
      ...(row.rest && { rest: moved ? onLink(row.rest) : row.rest }),
      ...(row.bend && { bend: bend(row.bend, moved) }),
    };
  }

  function bend(row: IAutoMovieRigBend, moved: boolean): IAutoMovieRigBend {
    const joint: string = name(row.joint);
    if (!moved) return { ...row, joint };
    const turn = (way: IAutoMovieVector3): IAutoMovieVector3 =>
      rotateVector(link.rotation, way);
    return row.type === "table"
      ? {
          ...row,
          joint,
          rows: row.rows.map(({ place, direction }) => ({
            place: pointOnLink(place),
            direction: turn(direction),
          })),
        }
      : { ...row, joint, direction: turn(row.direction) };
  }

  function map(value: IAutoMovieRigSymmetryMap): IAutoMovieRigSymmetryMap {
    const point: IAutoMovieVector3 = pointInRoot(value.point);
    return value.type === "mirror"
      ? { ...value, point, normal: rotateVector(root.rotation, value.normal) }
      : { ...value, point, axis: rotateVector(root.rotation, value.axis) };
  }

  function part(row: IAutoMovieRigLoose): IAutoMovieRigLoose {
    if (row.type === "joints")
      return { ...row, id: name(row.id), joints: row.joints.map(name) };
    const own: Pick<IAutoMovieRigLooseMatter, "id" | "rest" | "begin" | "fixed"> = {
      id: name(row.id),
      rest: each(row.rest, pointInRoot),
      ...(row.begin && { begin: each(row.begin, pointInRoot) }),
      fixed: row.fixed.map((fixed) => ({
        ...fixed,
        link: name(fixed.link),
        ...(fixed.at && {
          at: fixed.link === nested.root
            ? each(fixed.at, pointOnLink)
            : fixed.at,
        }),
      })),
    };
    switch (row.type) {
      case "cord":
        return {
          ...row,
          ...own,
          ...(row.flat && {
            flat: {
              ...row.flat,
              out: each(row.flat.out, (way) =>
                rotateVector(root.rotation, way),
              ),
            },
          }),
        };
      case "sheet":
        return { ...row, ...own, ...(row.over && { over: row.over.map(name) }) };
      case "volume":
        return { ...row, ...own };
    }
  }
}

/** Move each point of a list of coordinates. */
function each(
  values: Float64Array,
  move: (point: IAutoMovieVector3) => IAutoMovieVector3,
): Float64Array {
  const result: Float64Array = new Float64Array(values.length);
  for (let i: number = 0; i < values.length; i += 3) {
    const { x, y, z }: IAutoMovieVector3 = move({
      x: values[i]!,
      y: values[i + 1]!,
      z: values[i + 2]!,
    });
    result[i] = x;
    result[i + 1] = y;
    result[i + 2] = z;
  }
  return result;
}
