/** Why a channel moves nothing in a record. */
export type IChannelFault =
  | IChannelFault.IAddress
  | IChannelFault.IMissing
  | IChannelFault.IOther
  | IChannelFault.IField;
export namespace IChannelFault {
  interface IBase {
    /** What is wrong, as the end of a sentence about the channel. */
    readonly reason: string;
  }

  /** It is no canonical address of a value in this kind of record. */
  export interface IAddress extends IBase {
    readonly type: "address";
  }

  /** No member has the addressed id. */
  export interface IMissing extends IBase {
    readonly type: "missing";
    readonly member: string;
  }

  /** The member is of a kind that lacks the field, which another kind has. */
  export interface IOther extends IBase {
    readonly type: "other";
    readonly member: string;
    readonly key: string;
    readonly kind: string;
  }

  /**
   * The field is there and cannot be moved: it is `held` while it plays, lies in a
   * record that is `absent`, or takes samples of another `shape`.
   */
  export interface IField extends IBase {
    readonly type: "held" | "absent" | "shape";
    readonly key: string;
  }
}
