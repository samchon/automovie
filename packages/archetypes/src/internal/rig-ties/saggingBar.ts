import type {
  IAutoMovieModelBend,
  IAutoMovieModelDeclaration,
  IAutoMovieRigChannel,
} from "@automovie/interface";

/**
 * A bar, rail or wire on two supports that gives under a load at its middle.
 *
 * The channel `<name>Sag` says how many metres the middle lies from its place at
 * rest, and the staging sets it, since the load does not move it by itself. Where a
 * joint of the model goes as far as the middle does, `by` names it in place of the
 * channel.
 *
 * An even bar loaded there bends the most in the middle and not at all at its
 * supports. A wire has no stiffness, so it runs straight from each support to the load.
 *
 * @param bar The part, its name where its id is not one, its length between the
 *   supports, the greatest sag, where on the part the first support stands, what goes
 *   along, the direction in the part's own axes that it bends about, what drives it
 *   and whether it is a wire.
 * @returns The bend, and the channels that it adds to the model.
 */
export function saggingBar<D extends string>(bar: {
  readonly part: string;
  readonly name?: string;
  readonly span: IAutoMovieModelDeclaration.IBind<number, D>;
  readonly sag: IAutoMovieModelDeclaration.IBind<number, D>;
  readonly start?: IAutoMovieModelDeclaration.IBind<number, D>;
  readonly carries?: readonly string[];
  readonly about?: IAutoMovieModelBend["about"];
  readonly by?: string;
  readonly wire?: true;
}): {
  bend: IAutoMovieModelDeclaration.INode<IAutoMovieModelBend, D>;
  channels: readonly IAutoMovieModelDeclaration.INode<IAutoMovieRigChannel, D>[];
} {
  const { part, name = part, span, sag, start, carries, about, by, wire } = bar;
  const id: string = `${name}Sag`;
  const halvings: number = wire ? 1 : HALVINGS;
  return {
    bend: {
      id: `${id}Bend`,
      part,
      ...(start === undefined ? {} : { start }),
      length: span,
      about: about ?? LEVEL_ROUND_BAR,
      sag,
      longest: { operator: "*", left: 1 / (1 << halvings), right: span },
      halvings,
      held: "both",
      form: [
        { at: 0, bend: 0 },
        { at: 0.5, bend: 1 },
        { at: 1, bend: 0 },
      ],
      by: { coordinate: { of: by ?? id }, full: sag },
      ...(carries === undefined ? {} : { carries }),
    },
    channels: by === undefined
      ? [{ id, unit: "m", range: { least: 0, most: sag }, rest: 0 }]
      : [],
  };
}

/** A level round bar has its own X upward, so this lowers its middle. */
const LEVEL_ROUND_BAR: IAutoMovieModelBend["about"] = { x: 0, y: 0, z: 1 };

/** Authored fineness: eight links follow the curve of a bar. */
const HALVINGS: number = 3;
