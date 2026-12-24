/** Which node of a file stands for which joint, by name. */
export interface IAutoMovieJointMapping<Joint extends string = string> {
  /** Name of the naming scheme, used in messages. */
  name: string;

  /** Node and joint names. Of several entries for one node or joint the first counts. */
  entries: readonly IAutoMovieJointMapping.IEntry<Joint>[];
}

/** Parts of a joint mapping and what binding it gives. */
export namespace IAutoMovieJointMapping {
  /** One node name and the joint it stands for. */
  export interface IEntry<Joint extends string = string> {
    /** Exact node name in the file. */
    from: string;

    /** Joint name in the target rig. */
    to: Joint;
  }

  /** The nodes a mapping found in one file. */
  export interface IBinding<Joint extends string = string> {
    /** Joints whose name one node has. */
    pairs: IPair<Joint>[];

    /** Entries whose name no node has. */
    missing: IEntry<Joint>[];

    /** Entries whose name several nodes have. */
    ambiguous: IAmbiguous<Joint>[];

    /** Entries whose node or joint an earlier entry already has. They bind nothing. */
    repeated: IEntry<Joint>[];

    /** IDs of the nodes that no entry names. */
    unmapped: string[];
  }

  /** One node and its joint. */
  export interface IPair<Joint extends string = string> {
    /** Node ID. */
    node: string;

    /** Joint name in the target rig. */
    joint: Joint;
  }

  /** One entry and every node that has its name. */
  export interface IAmbiguous<
    Joint extends string = string,
  > extends IEntry<Joint> {
    /**
     * IDs of the nodes.
     *
     * @minItems 2
     */
    nodes: string[];
  }
}
