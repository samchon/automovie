import type { IClearBakeRequest } from "./IClearBakeRequest";
import type { IFitQueueRequest } from "./IFitQueueRequest";
import type { IFitRequest } from "./IFitRequest";
import type { IInitBakeRequest } from "./IInitBakeRequest";
import type { IPiecesRequest } from "./IPiecesRequest";
import type { ISampleRequest } from "./ISampleRequest";
import type { IShutdownRequest } from "./IShutdownRequest";

/** Messages accepted by a single contact worker. */
export type IWorkerRequest =
  | IPiecesRequest
  | IFitRequest
  | IFitQueueRequest
  | IInitBakeRequest
  | ISampleRequest
  | IClearBakeRequest
  | IShutdownRequest;
