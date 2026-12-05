import type {
  IAutoMovieMotionHumanAssistedTransfer,
  IAutoMovieMotionHumanMutual,
} from "@automovie/interface";

/** Assign the helper and helped roles to the same transfer. */
export const assistedTransferMutual: IAutoMovieMotionHumanMutual<
  IAutoMovieMotionHumanAssistedTransfer,
  IAutoMovieMotionHumanAssistedTransfer.Role
> = {
  name: "assistedTransfer",
  roles: ["helper", "helped"],
  act: (role, params, cast): IAutoMovieMotionHumanMutual.IAct => ({
    name: "assistedTransferBody",
    params: {
      ...params,
      role,
      partner: cast[role === "helper" ? "helped" : "helper"],
    },
  }),
};
