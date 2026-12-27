import type {
  IAutoMovieModelProducts,
  IAutoMovieModelRig,
  IAutoMovieRigCoordinate,
  IAutoMovieRigCoupling,
  IAutoMovieRigCouplingTie,
  IAutoMovieRigLoose,
  IAutoMovieRigLooseMatter,
  IAutoMovieRigRelation,
  IAutoMovieRigSymmetry,
  IAutoMovieRigSymmetryMap,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareCompose } from "../rigid-transforms/rigidTransform/prepareCompose";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { rotateVector } from "../rotation/quaternion";
import type { INestedRig } from "./INestedRig";
import { carryEnd } from "./carryEnd";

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
  nested: Pick<INestedRig, "stated" | "rename" | "root">,
  carrier: string,
  link: IAutoMovieRigidTransform,
  root: IAutoMovieRigidTransform,
): Stated {
  const { stated, rename } = nested;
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
        ends: row.ends.map(endName),
      })),
    }),
    ...(symmetries && { symmetries: symmetries.map(symmetry) }),
    ...(habits && {
      habits: habits.map((habit) => ({ ...habit, id: rename(habit.id, "row") })),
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
    return id === nested.root ? carrier : rename(id, "member");
  }

  function endName(id: string): string {
    return rename(id, "end");
  }

  function symmetry(row: IAutoMovieRigSymmetry): IAutoMovieRigSymmetry {
    const image = ({ of }: IAutoMovieRigSymmetry.IPart): (id: string) => string =>
      of === "end" ? endName : name;
    return {
      ...row,
      id: rename(row.id, "row"),
      map: map(row.map),
      parts: row.parts.map((part) => ({
        ...part,
        from: image(part)(part.from),
        to: image(part)(part.to),
      })),
      values: row.values.map((value) => ({
        ...value,
        coordinate: at(value.coordinate),
      })),
      // A preferred id stands for whatever the pairs with it name.
      ...(row.preferred && {
        preferred: row.preferred.flatMap((id) => {
          const pairs: readonly IAutoMovieRigSymmetry.IPart[] =
            row.parts.filter(({ from, to }) => from === id || to === id);
          return pairs.length === 0
            ? [name(id)]
            : [...new Set(pairs.map((part) => image(part)(id)))];
        }),
      }),
    };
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
    const id: string = rename(row.id, "row");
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
    const id: string = rename(row.id, "row");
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

  function site(
    row: IAutoMovieModelProducts.IStatedSite,
  ): IAutoMovieModelProducts.IStatedSite {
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
      ...(surface?.type === "solid" && {
        surface: { ...surface, solid: name(surface.solid) },
      }),
    };
  }

  function end(
    row: IAutoMovieModelProducts.IStatedEnd,
  ): IAutoMovieModelProducts.IStatedEnd {
    const own: IAutoMovieModelProducts.IStatedEnd =
      row.from === nested.root ? carryEnd(row, link) : row;
    return {
      ...own,
      id: endName(row.id),
      from: name(row.from),
      site: name(row.site),
      ...(own.bend && { bend: { ...own.bend, joint: name(own.bend.joint) } }),
    };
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
    const own: Pick<
      IAutoMovieRigLooseMatter,
      "id" | "rest" | "begin" | "fixed" | "parts" | "carries"
    > = {
      id: name(row.id),
      ...(row.parts && { parts: row.parts.map((id) => rename(id, "part")) }),
      ...(row.carries && {
        carries: row.carries.map((one) => ({
          ...one,
          part: rename(one.part, "part"),
        })),
      }),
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
        return {
          ...row,
          ...own,
          ...(row.over && { over: row.over.map(name) }),
        };
      case "volume":
        return { ...row, ...own };
    }
  }
}

type Stated = IAutoMovieModelProducts.IStatedRig;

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
