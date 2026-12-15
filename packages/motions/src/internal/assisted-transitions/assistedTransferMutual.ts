import type {
  IAutoMovieMotionHumanAssistedTransfer,
  IAutoMovieMotionHumanMutual,
} from "@automovie/interface";

/** Assign the helper and helped roles to the same transfer. */
export function assistedTransferMutual(): IAutoMovieMotionHumanMutual<
  IAutoMovieMotionHumanAssistedTransfer,
  IAutoMovieMotionHumanAssistedTransfer.Role
> {
  return {
    name: "assistedTransfer",
    roles: ["helper", "helped"],
    act: (
      role: IAutoMovieMotionHumanAssistedTransfer.Role,
      params: IAutoMovieMotionHumanAssistedTransfer,
      cast: Readonly<Record<IAutoMovieMotionHumanAssistedTransfer.Role, string>>,
    ): IAutoMovieMotionHumanMutual.IAct => ({
      name: "assistedTransferBody",
      params: {
        ...params,
        role,
        partner: cast[role === "helper" ? "helped" : "helper"],
      },
    }),
  };
}
