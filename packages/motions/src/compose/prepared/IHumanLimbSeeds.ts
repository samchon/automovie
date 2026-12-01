import type {
  IAutoMovieJointPose,
  IAutoMovieMotionHumanResolveHumanPosture,
} from "@automovie/interface";

/*
 * What a placed act's limb goals are solved from: the seed each is continued
 * from at a second, and the legs' fit while they hold still.
 */
export interface IHumanLimbSeeds {
  /* The seed each limb's goal is solved from at an action second. */
  near: (seconds: number) => IAutoMovieMotionHumanResolveHumanPosture.INear;

  /* The legs' fit while they and the body under them hold still. */
  legs?: IHumanLimbSeeds.ILegs;
}

export namespace IHumanLimbSeeds {
  /* The legs' fit over a window in which nothing a leg's fit reads moves. */
  export interface ILegs {
    /* The window's first action second. */
    from: number;

    /* The window's last action second. */
    to: number;

    /* The legs' joints in the skeleton's bone order, none for another bone. */
    joints: readonly (IAutoMovieJointPose | undefined)[];

    /* The legs' seeds. */
    seeds: IAutoMovieMotionHumanResolveHumanPosture.ISeeded["seeds"];
  }
}
