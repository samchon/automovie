/**
 * The id of a placed prop that remembers, for the type checker only, which sites
 * its model declares.
 *
 * It is a plain string at run time. A template that needs a site asks for a
 * reference to a prop that has it, so a hat handed to a phone call is refused
 * before anything runs. A plain string stays assignable, and says nothing of its
 * sites.
 *
 * @example
 *   function phoneCall(props: { phone: IAutoMoviePropRef<"earpiece"> }): IAutoMovieMotionHumanPlay;
 *
 * @template Affordance The ids of the sites the prop has.
 */
export type IAutoMoviePropRef<Affordance extends string = string> = string extends Affordance
  ? string
  : string & {
      /** Read by the type checker alone. No reference carries it. */
      readonly affordances?: Readonly<Record<Affordance, true>>;
    };
