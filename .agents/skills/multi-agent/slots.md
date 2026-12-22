# Slots

A slot is a place for one owner: an agent that carries a product outcome through implementation, verification and repair. The user's cap limits owners. When the user sets no cap, it is eight. A user order that counts agents differently replaces these rules.

## What takes a slot

| Agent | Takes a slot |
| --- | --- |
| Owner of an outcome, including a design owner | Yes |
| Owner that the user lets run its own subagents | Yes, one; its subagents count against the limit the user gave that owner |
| Supervisor, coordinator, auditor | No |
| Investigator, adviser or reviewer that only reads and reports | No |
| Agent that only revises skills or does simple documentation work | No |
| One-off agent for a single task beside the outcomes, such as a commit or a record | No |

An agent that holds several roles takes a slot if one of them does. An investigator or one-off agent that takes over an outcome takes a slot from then on.

## Filling a slot

The cap is a maximum. A free slot is no reason to start an agent or to split an outcome.

Start an owner at once when all of these hold:

- a user order covers the outcome;
- no existing owner, running or stopped, holds the outcome or shares its cause, contract or files;
- the inputs and user decisions it needs to start exist;
- a slot is free.

If an existing owner holds the outcome or shares its cause, contract or files, give the work to that owner. In every other case, leave the slot free.

Never start an owner above the cap. When the user orders one while every slot is taken, ask the user which order holds.

## Counting

Count from the list of owners by thread ID. Never add new starts to an earlier total.

- Count an owner while its run is unfinished or a command it started still runs.
- Leave out finished, stopped, replaced and retired agents. A resumed owner counts again.
- State the used slots and the cap with the owners' names. List the running agents that take no slot separately, and never add them to the count.
