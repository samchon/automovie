import type { IHumanF1NativeFullBuildRequest } from "./IHumanF1NativeFullBuildRequest";
import type { IHumanF1NativeTapeBuildRequest } from "./IHumanF1NativeTapeBuildRequest";

/*
 * Qualified native field/source construction under one immutable original
 * invocation.
 */
/**
 * The actual complete-source or two-family tape request, never a padded
 * partial figure.
 */
export type HumanF1NativeBuildRequest = IHumanF1NativeFullBuildRequest | IHumanF1NativeTapeBuildRequest;
