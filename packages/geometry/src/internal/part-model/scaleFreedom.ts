import type {
  IAutoMovieRigFactor,
  IAutoMovieRigFreedom,
  IAutoMovieRigStrength,
} from "@automovie/interface";

/**
 * State the freedom of a coordinate for a part that is drawn at another size.
 *
 * Values and speeds follow the unit of the coordinate, and the comfort keeps its cost at the
 * scaled value. Stiffness, damping, friction and strength stay as stated, because a size
 * alone tells no force.
 *
 * @param own Factor of the values of the coordinate, 1 for a turn.
 * @param leader Factor of the values of the coordinate that narrows its range.
 */
export function scaleFreedom<Freedom extends Partial<IAutoMovieRigFreedom>>(
  freedom: Freedom,
  own: number,
  leader: number,
): Freedom {
  if (own === 1 && (leader === 1 || freedom.rangeBy === undefined)) return freedom;
  const { range, rangeBy, rest, comfort, speed, acceleration, strength } = freedom;
  return {
    ...freedom,
    ...(range && { range: { least: range.least * own, most: range.most * own } }),
    ...(rangeBy && {
      rangeBy: {
        ...rangeBy,
        rows: rangeBy.rows.map(({ at, least, most }) => ({
          at: at * leader,
          least: least * own,
          most: most * own,
        })),
      },
    }),
    ...(rest !== undefined && { rest: rest * own }),
    ...(comfort && {
      comfort: comfort.type === "square"
        ? {
            ...comfort,
            below: comfort.below / (own * own),
            above: comfort.above / (own * own),
          }
        : {
            ...comfort,
            rows: comfort.rows.map(({ at, slope }) => ({ at: at * own, slope: slope / own })),
          },
    }),
    ...(speed !== undefined && { speed: speed * own }),
    ...(acceleration !== undefined && { acceleration: acceleration * own }),
    ...(strength && {
      strength: { raising: direction(strength.raising), lowering: direction(strength.lowering) },
    }),
  };

  function direction(
    { byValue, bySpeed, ...most }: IAutoMovieRigStrength.IDirection,
  ): IAutoMovieRigStrength.IDirection {
    return {
      ...most,
      ...(byValue && { byValue: byValue.map(factor) }),
      ...(bySpeed && { bySpeed: bySpeed.map(factor) }),
    };
  }

  function factor(row: IAutoMovieRigFactor): IAutoMovieRigFactor {
    return { ...row, at: row.at * own };
  }
}
