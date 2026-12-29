# T3 Code Queue Handling

Use this guide when a T3 Code queue needs review, triage, or cleanup without executing queued work.

## Scope

- Treat the queue as a message transport problem, not a work execution problem.
- Preserve every user message in full unless a rule explicitly allows removal or deduplication.
- Keep human messages ahead of ordinary worker messages when the platform supports reordering.
- Avoid duplicate timers, routine pings, and parallel queue actions that could race each other.

## Recommended flow

1. Read the live queue state and the active thread state first.
2. Identify running main work, then sort ordinary human messages before ordinary worker messages.
3. Promote only to the exact target run that is authorized for the message.
4. Keep original messages unchanged when a race, unsupported action, or missing target would make the result uncertain.
5. Recheck counts after each change so the queue state still matches the intended order.

## Notification handling

- Automatic completion notices are not direct promotion targets.
- When backlog relief is explicitly authorized, relay the full system notice only once to one active run.
- Verify the original text and exact message identity before any cancellation of redundant automatic copies.
- Never execute queued content while handling notifications.

## Worker setup

- If a dedicated worker is authorized, create one cheap worker only.
- Give it one bound fresh session and one 60000 ms interval.
- Do not create duplicate timers or routine pollers.
- Keep the worker focused on queue handling only.

## Safety rules

- Never interrupt or duplicate a human message.
- Never reorder messages unless the platform supports the operation.
- Never cancel anything that has not been verified as a redundant automatic copy.
- When unsure, preserve the original queue state and report the uncertainty.

## Verification

- Confirm the guide reflects only queue handling and no queue operations are invoked while writing it.
- Check links in the index after adding this page.
