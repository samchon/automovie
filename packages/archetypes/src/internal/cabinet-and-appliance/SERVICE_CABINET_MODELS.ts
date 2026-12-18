import type { AutoMovieArchetypeMachine } from "../../models/architecture/interior/AutoMovieArchetypeMachine";

/*
 * The shared measured rectangular cabinet and its two exterior contact frames.
 */
/**
 * Each kind's models with the width each gives, metres, the default first: a
 * vending machine's Merchant 4 and Merchant 6; the other kinds have one read
 * model.
 */
export const SERVICE_CABINET_MODELS: typeof AutoMovieArchetypeMachine.MODELS = {
  vendingMachine: {
    "Merchant 4": { width: 0.895 },
    "Merchant 6": { width: 1.18 },
  },
};
